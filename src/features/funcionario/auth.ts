import { demoCodes, demoDocuments, workday } from '@/mocks/workday';
import { maskPhone } from '@/lib/mask';
import type { LoginInput } from './schemas';

/*
 * Inicio de sesión del operador, con la forma de la API del backend
 * (docs/api.md, "App del operador"): POST /operador/sesion/codigo y
 * POST /operador/sesion/verificar, con token `vso_…`. No usa Better Auth.
 *
 * Hoy responde `mockAuth`, que imita al servidor (intentos, vencimiento, límite
 * por minuto, celular pendiente de aprobación). En la Fase 5 se reemplaza por una
 * implementación sobre apiFetch; las pantallas solo conocen esta interfaz.
 */

/** Intentos por código (`intentos_max`). Con 0 restantes el código muere y se vuelve a F01. */
export const MAX_ATTEMPTS = 3;
/** El código vence a los 5 minutos. */
export const LOGIN_CODE_TTL_SECONDS = 5 * 60;
/** `limite_sesion`: más de 5 pedidos o verificaciones por minuto → esperar `Retry-After`. */
export const SESSION_RATE_LIMIT = 5;
export const SESSION_RATE_WINDOW_SECONDS = 60;

export interface CodeRequest {
	/** `solicitud`: identifica el código pedido; se envía al verificar. */
	requestId: string;
	/** Celular ya enmascarado por el servidor: `***4521`. */
	maskedPhone: string;
	channel: 'whatsapp' | 'sms';
	/** Vencimiento del código, en ms desde epoch. */
	expiresAt: number;
	maxAttempts: number;
}

export interface OfficerSession {
	token: string;
	expiresAt: number;
	user: { name: string; entity: string };
	workdayId: string | null;
}

export type RateLimited = { status: 'rate-limited'; retryAfterSeconds: number };

export type RequestCodeResult = ({ status: 'sent' } & CodeRequest) | RateLimited;

export type VerifyResult =
	| { status: 'ok'; session: OfficerSession }
	| { status: 'pending-approval' }
	| { status: 'invalid'; attemptsLeft: number }
	| RateLimited;

export interface OfficerAuth {
	/** Pide el código. Responde igual existan o no los datos. */
	requestCode(input: LoginInput): Promise<RequestCodeResult>;
	/** Mismo error para cualquier dato que falle: no se dice cuál. */
	verifyCode(input: { requestId: string; code: string; deviceId: string }): Promise<VerifyResult>;
	/** "Terminar jornada": revoca la sesión. */
	closeSession(): Promise<void>;
}

/* ---------- Token en memoria ---------- */

/*
 * El token se guarda solo en memoria (AGENTS.md: nada sensible en persistencia).
 * Al recargar la página hay que volver a pedir código. La Fase 5 decidirá si se
 * guarda cifrado con el PIN para trabajar sin señal tras recargar.
 */
let currentSession: OfficerSession | null = null;

export function getSession(): OfficerSession | null {
	return currentSession;
}

export function setSession(session: OfficerSession | null) {
	currentSession = session;
}

/* ---------- Id de instalación ---------- */

const DEVICE_KEY = 'veridia-dispositivo';
const DEVICE_PATTERN = /^[A-Za-z0-9_-]{22,64}$/;

/**
 * `dispositivo`: id de instalación de la app (22 a 64 caracteres). No es un dato
 * sensible: el equipo aprueba cada dispositivo, así que se guarda para que no
 * cambie entre visitas.
 */
export function getDeviceId(): string {
	const saved = localStorage.getItem(DEVICE_KEY);
	if (saved && DEVICE_PATTERN.test(saved)) return saved;
	const id = crypto.randomUUID();
	localStorage.setItem(DEVICE_KEY, id);
	return id;
}

/* ---------- Simulación del servidor ---------- */

interface PendingCode {
	documentNumber: string;
	expiresAt: number;
	attemptsLeft: number;
}

/** Simula el servidor. Cada instancia tiene sus propios códigos y su propio límite por minuto. */
export function createMockAuth(): OfficerAuth {
	const codes = new Map<string, PendingCode>();
	let calls: number[] = [];

	function rateLimited(): RateLimited | null {
		const now = Date.now();
		calls = calls.filter((at) => now - at < SESSION_RATE_WINDOW_SECONDS * 1000);
		if (calls.length >= SESSION_RATE_LIMIT) {
			const oldest = calls[0] ?? now;
			const retryAfterSeconds = Math.ceil((oldest + SESSION_RATE_WINDOW_SECONDS * 1000 - now) / 1000);
			return { status: 'rate-limited', retryAfterSeconds };
		}
		calls.push(now);
		return null;
	}

	return {
		async requestCode(input) {
			const limited = rateLimited();
			if (limited) return limited;
			const requestId = crypto.randomUUID().replaceAll('-', '').slice(0, 16);
			const expiresAt = Date.now() + LOGIN_CODE_TTL_SECONDS * 1000;
			codes.set(requestId, { documentNumber: input.documentNumber, expiresAt, attemptsLeft: MAX_ATTEMPTS });
			return {
				status: 'sent',
				requestId,
				maskedPhone: maskPhone(workday.officer.phone),
				channel: 'whatsapp',
				expiresAt,
				maxAttempts: MAX_ATTEMPTS,
			};
		},

		async verifyCode({ requestId, code }) {
			const limited = rateLimited();
			if (limited) return limited;
			const pending = codes.get(requestId);
			if (!pending || pending.attemptsLeft <= 0) return { status: 'invalid', attemptsLeft: 0 };

			const valid = code === demoCodes.login && Date.now() < pending.expiresAt;
			if (!valid) {
				pending.attemptsLeft -= 1;
				if (pending.attemptsLeft === 0) codes.delete(requestId);
				return { status: 'invalid', attemptsLeft: pending.attemptsLeft };
			}

			codes.delete(requestId);
			if (pending.documentNumber === demoDocuments.pendingDevice) return { status: 'pending-approval' };
			return {
				status: 'ok',
				session: {
					token: `vso_demo_${requestId}`,
					expiresAt: Date.now() + 8 * 60 * 60 * 1000,
					user: { name: workday.officer.fullName, entity: workday.point.entity },
					workdayId: 'jornada-demo',
				},
			};
		},

		async closeSession() {
			setSession(null);
		},
	};
}

export const officerAuth: OfficerAuth = createMockAuth();
