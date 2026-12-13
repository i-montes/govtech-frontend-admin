import { ApiError, apiFetch } from '@/lib/api/client';
import { env } from '@/lib/env';
import {
	codeRequestResponseSchema,
	invalidCodeBodySchema,
	sessionResponseSchema,
	verifyResponseSchema,
	type ApiPanelUser,
} from './schemas';
import { loadPanelSession } from './session';

/*
 * Ingreso al panel de la entidad y la veeduría (docs/api.md, "Panel"):
 * POST /panel/sesion/codigo → POST /panel/sesion/verificar → token `vsp_…` de 8 h.
 *
 * Hay dos implementaciones con la misma interfaz: `httpPanelAuth` llama al
 * backend con apiFetch y `demoPanelAuth` imita al servidor en el navegador
 * (cuentas de prueba, código 123456). `PUBLIC_PANEL_AUTH` elige cuál.
 */

/**
 * En el código la llamamos "entidad"; el backend la llama `funcionario`
 * (admin de una entidad), que no es el funcionario que entrega con el celular.
 */
export type PanelRole = 'entidad' | 'veeduria';

export interface PanelUser {
	name: string;
	role: PanelRole;
	/** La veeduría no tiene entidad. */
	entity: { id: string; name: string } | null;
}

export interface PanelSession {
	token: string;
	/** ms desde epoch. */
	expiresAt: number;
	user: PanelUser;
}

export interface PanelCodeRequest {
	requestId: string;
	/** Ya enmascarados por el servidor: `a*****@cali.gov.co`, `***9001`. */
	sentTo: { email: string; phone: string };
	expiresAt: number;
	maxAttempts: number;
}

type RateLimited = { status: 'rate-limited'; retryAfterSeconds: number };

export type PanelRequestResult = ({ status: 'sent' } & PanelCodeRequest) | RateLimited;

export type PanelVerifyResult =
	| { status: 'ok'; session: PanelSession }
	/** Mismo resultado para correo, código, vencimiento o cuenta no válida. */
	| { status: 'invalid'; attemptsLeft: number }
	| RateLimited;

export interface PanelAuth {
	requestCode(email: string): Promise<PanelRequestResult>;
	verifyCode(input: { requestId: string; code: string }): Promise<PanelVerifyResult>;
	/** `null` si la sesión ya no vale (401 `sesion_invalida`). */
	getSession(token: string): Promise<{ user: PanelUser; expiresAt: number } | null>;
	closeSession(token: string): Promise<void>;
}

/** Intentos por código (`intentos_max`). Con 0 restantes hay que pedir otro. */
export const PANEL_MAX_ATTEMPTS = 3;
const CODE_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60 * 1000;

function toUser(user: ApiPanelUser): PanelUser {
	return {
		name: user.nombre,
		role: user.rol === 'veeduria' ? 'veeduria' : 'entidad',
		entity: user.entidad ? { id: user.entidad.id, name: user.entidad.nombre } : null,
	};
}

/* ---------- Backend real ---------- */

/** `limite_sesion` es por minuto: ApiError no expone el header Retry-After. */
const RATE_RETRY_SECONDS = 60;

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

export const httpPanelAuth: PanelAuth = {
	async requestCode(email) {
		try {
			const data = await apiFetch('/panel/sesion/codigo', {
				method: 'POST',
				credentials: 'omit',
				body: { correo: email },
				schema: codeRequestResponseSchema,
			});
			return {
				status: 'sent',
				requestId: data.solicitud,
				sentTo: { email: data.enviado_a.correo, phone: data.enviado_a.celular },
				expiresAt: Date.parse(data.expira_en),
				maxAttempts: data.intentos_max,
			};
		} catch (error) {
			if (error instanceof ApiError && error.status === 429) {
				return { status: 'rate-limited', retryAfterSeconds: RATE_RETRY_SECONDS };
			}
			throw error;
		}
	},

	async verifyCode({ requestId, code }) {
		try {
			const data = await apiFetch('/panel/sesion/verificar', {
				method: 'POST',
				credentials: 'omit',
				body: { solicitud: requestId, codigo: code },
				schema: verifyResponseSchema,
			});
			return {
				status: 'ok',
				session: { token: data.token, expiresAt: Date.parse(data.expira_en), user: toUser(data.usuario) },
			};
		} catch (error) {
			if (error instanceof ApiError && error.status === 401) {
				const body = invalidCodeBodySchema.safeParse(error.body);
				return { status: 'invalid', attemptsLeft: body.success ? body.data.intentos_restantes : 0 };
			}
			if (error instanceof ApiError && error.status === 429) {
				return { status: 'rate-limited', retryAfterSeconds: RATE_RETRY_SECONDS };
			}
			throw error;
		}
	},

	async getSession(token) {
		try {
			const data = await apiFetch('/panel/sesion', {
				credentials: 'omit',
				headers: bearer(token),
				schema: sessionResponseSchema,
			});
			return { user: toUser(data.usuario), expiresAt: Date.parse(data.expira_en) };
		} catch (error) {
			if (error instanceof ApiError && error.isUnauthorized) return null;
			throw error;
		}
	},

	async closeSession(token) {
		await apiFetch('/panel/sesion/cerrar', { method: 'POST', credentials: 'omit', headers: bearer(token) });
	},
};

/* ---------- Demo en el navegador ---------- */

/** Cuentas de prueba del backend (docs/api.md, "Cómo autenticarse"). */
export const demoPanelAccounts = {
	entidad: 'admin.demo@cali.gov.co',
	veeduria: 'veeduria.demo@veridia.example',
} as const;
export const DEMO_PANEL_CODE = '123456';

const demoUsers: Record<string, { user: ApiPanelUser; phone: string }> = {
	[demoPanelAccounts.entidad]: {
		user: {
			nombre: 'Admin Demo',
			rol: 'funcionario',
			entidad: { id: 'ent-cali', nombre: 'Alcaldía de Cali', nit: '890399011' },
		},
		phone: '***9001',
	},
	[demoPanelAccounts.veeduria]: {
		user: { nombre: 'Veeduría Demo', rol: 'veeduria', entidad: null },
		phone: '***9002',
	},
};

/** Primera letra, cinco asteriscos fijos y el dominio: no revela el largo. */
export function maskEmail(email: string) {
	const [local = '', domain = ''] = email.split('@');
	return `${local.slice(0, 1)}*****@${domain}`;
}

/** Celular falso estable para un correo que no existe: la respuesta no lo delata. */
function fakePhone(email: string) {
	let hash = 0;
	for (const char of email) hash = (hash * 31 + char.charCodeAt(0)) % 10000;
	return `***${String(hash).padStart(4, '0')}`;
}

function randomId(length: number) {
	const bytes = crypto.getRandomValues(new Uint8Array(length));
	return Array.from(bytes, (b) => (b % 36).toString(36)).join('');
}

interface DemoRequest {
	email: string;
	attemptsLeft: number;
	expiresAt: number;
}

/**
 * Crea una demo independiente (las pruebas usan una nueva cada vez).
 * `restoreFromTab`: acepta la sesión guardada en la pestaña (la demo en el navegador
 * se recarga en cada página); el backend simulado de las pruebas no lo hace.
 */
export function createDemoPanelAuth(now: () => number = Date.now, { restoreFromTab = true } = {}): PanelAuth {
	const requests = new Map<string, DemoRequest>();
	const sessions = new Map<string, { user: ApiPanelUser; expiresAt: number }>();
	const revoked = new Set<string>();
	let hits: number[] = [];

	function limited(): RateLimited | null {
		const time = now();
		hits = hits.filter((t) => time - t < RATE_WINDOW_MS);
		if (hits.length >= RATE_LIMIT) {
			const oldest = hits[0] ?? time;
			return { status: 'rate-limited', retryAfterSeconds: Math.ceil((oldest + RATE_WINDOW_MS - time) / 1000) };
		}
		hits.push(time);
		return null;
	}

	return {
		async requestCode(rawEmail) {
			const blocked = limited();
			if (blocked) return blocked;
			const email = rawEmail.trim().toLowerCase();
			const requestId = randomId(16);
			const expiresAt = now() + CODE_TTL_MS;
			requests.set(requestId, { email, attemptsLeft: PANEL_MAX_ATTEMPTS, expiresAt });
			return {
				status: 'sent',
				requestId,
				sentTo: { email: maskEmail(email), phone: demoUsers[email]?.phone ?? fakePhone(email) },
				expiresAt,
				maxAttempts: PANEL_MAX_ATTEMPTS,
			};
		},

		async verifyCode({ requestId, code }) {
			const blocked = limited();
			if (blocked) return blocked;
			const request = requests.get(requestId);
			if (!request || request.attemptsLeft <= 0) return { status: 'invalid', attemptsLeft: 0 };
			const account = demoUsers[request.email];
			if (account && code === DEMO_PANEL_CODE && now() < request.expiresAt) {
				requests.delete(requestId);
				const token = `vsp_${randomId(32)}`;
				const expiresAt = now() + SESSION_TTL_MS;
				sessions.set(token, { user: account.user, expiresAt });
				return { status: 'ok', session: { token, expiresAt, user: toUser(account.user) } };
			}
			request.attemptsLeft -= 1;
			return { status: 'invalid', attemptsLeft: request.attemptsLeft };
		},

		async getSession(token) {
			const session = sessions.get(token) ?? restoreDemoSession(token);
			if (!session || now() >= session.expiresAt) return null;
			sessions.set(token, session);
			return { user: toUser(session.user), expiresAt: session.expiresAt };
		},

		async closeSession(token) {
			sessions.delete(token);
			revoked.add(token);
		},
	};

	/*
	 * Cada pantalla del panel es una página: la demo vuelve a cargarse en cada una
	 * y no recuerda las sesiones que dio. Acepta el token guardado en esta pestaña,
	 * como haría el servidor con una sesión viva.
	 */
	function restoreDemoSession(token: string) {
		if (!restoreFromTab || revoked.has(token)) return null;
		const stored = loadPanelSession();
		if (stored?.token !== token) return null;
		const account = Object.values(demoUsers).find((a) => toUser(a.user).role === stored.user.role);
		return account ? { user: account.user, expiresAt: stored.expiresAt } : null;
	}
}

export const demoPanelAuth = createDemoPanelAuth();

export const panelAuth: PanelAuth = env.PUBLIC_PANEL_AUTH === 'api' ? httpPanelAuth : demoPanelAuth;
