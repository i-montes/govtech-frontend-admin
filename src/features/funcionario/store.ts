import { create } from 'zustand';

import { MAX_ATTEMPTS, type CodeRequest } from './auth';
import type { LoginInput, SearchInput } from './schemas';
import type { ScreenId } from './screens';

/** F14b: el comerciante queda bloqueado 2 horas. */
export const MERCHANT_LOCK_SECONDS = 2 * 60 * 60;

export type PendingState = 'sealed' | 'sending' | 'alert';

/** Entrega guardada en el celular que espera envío (F15, F18). */
export interface PendingDelivery {
	receipt: string;
	supportName: string;
	/** Solo enmascarado: '···· 4567'. */
	maskedDocument: string;
	time: string;
	state: PendingState;
}

/** Documento consultado en F07 y su clave en la lista (`null`: no está, sin historial). */
export interface Lookup extends SearchInput {
	entryKey: string | null;
}

export interface Receipt {
	code: string;
	time: string;
	maskedPhone: string;
}

export interface DeliveryInput {
	supportName: string;
	maskedDocument: string;
	maskedPhone: string;
	yellow: boolean;
	offline: boolean;
}

export interface YellowDecision {
	reason: string | null;
	otherText: string;
}

/*
 * Estado de UI de la app del funcionario (AGENTS.md §6). No se persiste: el PIN
 * y la sesión viven solo en memoria; al recargar se vuelve a F01.
 * La cola de pendientes es local a propósito (entregas sin señal); en la Fase 5
 * se guarda cifrada en IndexedDB y se envía al backend.
 */
export interface FuncionarioState {
	screen: ScreenId;
	/** Pantallas apiladas por la app, para saber si "Volver" puede usar el historial. */
	depth: number;
	/** Cómo debe reflejar el router el último cambio de pantalla en el historial del navegador. */
	navMode: 'push' | 'replace';
	/** Pantalla en la que estaba al bloquearse la app (F04b vuelve ahí). */
	lockedFrom: ScreenId | null;

	/** Datos del último pedido de código, para rellenar F01 y pedir otro. */
	login: LoginInput | null;
	codeRequest: CodeRequest | null;
	/** `intentos_restantes` del código actual, según el servidor. */
	attemptsLeft: number;
	/** `limite_sesion`: hasta cuándo esperar antes de pedir o verificar otro código (F02c). */
	rateLimitedUntil: number;
	/** Aviso en F01: el código murió tras 3 intentos, o no hubo conexión al pedirlo. */
	loginNotice: 'code-dead' | 'network' | null;
	/** Hay sesión del servidor (token `vso_` en memoria, ver auth.ts). */
	authenticated: boolean;

	pin: string | null;
	pinAttempts: number;
	sessionStarted: boolean;

	lookup: Lookup | null;
	yellow: YellowDecision;
	merchantAttempts: number;
	/** F14b: hasta cuándo está bloqueado cada comerciante, por su clave en la lista. */
	merchantLocks: Record<string, number>;
	/** Clave del comerciante que pasó la verificación de F14 (habilita F16). */
	verifiedKey: string | null;

	deliveriesToday: number;
	yellowUsed: number;
	pending: PendingDelivery[];
	lastReceipt: Receipt | null;
	/** Aviso de una sola vez en la jornada (por ejemplo, "Reporte enviado"). */
	notice: string | null;

	/** `replace`: no deja la pantalla actual en el historial (errores, pasos que no se repiten). */
	navigate: (screen: ScreenId, options?: { replace?: boolean }) => void;
	/** Llamado por el router cuando cambia la ruta (atrás/adelante del navegador). */
	syncFromHistory: (screen: ScreenId, depth: number) => void;

	codeSent: (input: LoginInput, request: CodeRequest) => void;
	/** Devuelve 'dead' si ya no quedan intentos: hay que volver a F01. */
	codeRejected: (attemptsLeft: number) => 'retry' | 'dead';
	rateLimit: (retryAfterSeconds: number) => void;
	/** No se pudo pedir el código (sin conexión o error del servidor). */
	codeRequestFailed: (input: LoginInput) => void;
	signedIn: () => void;

	setPin: (pin: string) => void;
	failPin: () => 'retry' | 'locked';
	resetPinAttempts: () => void;
	lock: () => void;
	unlock: () => void;
	/** Abre la jornada con los contadores que trae el servidor (entregas y amarillos de hoy). */
	startWorkday: (counts: { deliveriesToday: number; yellowUsed: number }) => void;

	setLookup: (lookup: Lookup) => void;
	setYellow: (decision: Partial<YellowDecision>) => void;
	failMerchantCode: (entryKey: string) => 'retry' | 'locked';
	merchantVerified: (entryKey: string) => void;
	registerDelivery: (delivery: DeliveryInput) => void;

	/** Rellena el estado para entrar por enlace directo (`/app/resultado/amarillo/`). Solo demo. */
	/** Quita de la cola las entregas que el servidor ya recibió. */
	pendingSent: (receipts: ReadonlyArray<string>) => void;
	/** Cierra la sesión y borra todo el estado de la jornada. */
	endWorkday: () => void;
	showNotice: (notice: string) => void;
	clearNotice: () => void;

	hydrate: (partial: Partial<FuncionarioState>) => void;
}

const emptyYellow: YellowDecision = { reason: null, otherText: '' };

function secondsFromNow(seconds: number): number {
	return Date.now() + seconds * 1000;
}

function receiptCode(): string {
	return `E-${Math.random().toString(16).slice(2, 6).toUpperCase()}`;
}

function clockTime(): string {
	return new Date().toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit', hour12: false });
}

export const useFuncionarioStore = create<FuncionarioState>()((set, get) => ({
	screen: 'F01',
	depth: 0,
	navMode: 'replace',
	lockedFrom: null,

	login: null,
	codeRequest: null,
	attemptsLeft: MAX_ATTEMPTS,
	rateLimitedUntil: 0,
	loginNotice: null,
	authenticated: false,

	pin: null,
	pinAttempts: 0,
	sessionStarted: false,

	lookup: null,
	yellow: emptyYellow,
	merchantAttempts: 0,
	merchantLocks: {},
	verifiedKey: null,

	deliveriesToday: 0,
	yellowUsed: 0,
	pending: [],
	lastReceipt: null,
	notice: null,

	navigate: (screen, options) =>
		set((state) =>
			options?.replace
				? { screen, navMode: 'replace' }
				: { screen, depth: state.depth + 1, navMode: 'push' },
		),
	syncFromHistory: (screen, depth) => set({ screen, depth, navMode: 'replace' }),

	codeSent: (input, request) =>
		set({ login: input, codeRequest: request, attemptsLeft: request.maxAttempts, loginNotice: null }),
	codeRejected: (attemptsLeft) => {
		if (attemptsLeft <= 0) {
			set({ codeRequest: null, attemptsLeft: MAX_ATTEMPTS, loginNotice: 'code-dead' });
			return 'dead';
		}
		set({ attemptsLeft });
		return 'retry';
	},
	rateLimit: (retryAfterSeconds) => set({ rateLimitedUntil: secondsFromNow(retryAfterSeconds) }),
	codeRequestFailed: (input) => set({ login: input, loginNotice: 'network' }),
	signedIn: () => set({ authenticated: true, codeRequest: null, attemptsLeft: MAX_ATTEMPTS, loginNotice: null }),

	setPin: (pin) => set({ pin, pinAttempts: 0 }),
	failPin: () => {
		const attempts = get().pinAttempts + 1;
		if (attempts >= MAX_ATTEMPTS) {
			// Sin PIN válido hay que volver a pedir código (F04c). Las entregas guardadas se conservan.
			set({ pinAttempts: attempts, pin: null });
			return 'locked';
		}
		set({ pinAttempts: attempts });
		return 'retry';
	},
	resetPinAttempts: () => set({ pinAttempts: 0 }),
	lock: () =>
		set((state) => ({ screen: 'F04b', depth: state.depth + 1, navMode: 'push', lockedFrom: state.screen, pinAttempts: 0 })),
	unlock: () =>
		set((state) => ({ screen: state.lockedFrom ?? 'F06', navMode: 'replace', lockedFrom: null, pinAttempts: 0 })),
	startWorkday: ({ deliveriesToday, yellowUsed }) => set({ sessionStarted: true, deliveriesToday, yellowUsed }),

	setLookup: (lookup) => set({ lookup, yellow: emptyYellow, merchantAttempts: 0, verifiedKey: null }),
	setYellow: (decision) => set((state) => ({ yellow: { ...state.yellow, ...decision } })),
	failMerchantCode: (entryKey) => {
		const attempts = get().merchantAttempts + 1;
		if (attempts >= MAX_ATTEMPTS) {
			set((state) => ({
				merchantAttempts: 0,
				merchantLocks: { ...state.merchantLocks, [entryKey]: secondsFromNow(MERCHANT_LOCK_SECONDS) },
			}));
			return 'locked';
		}
		set({ merchantAttempts: attempts });
		return 'retry';
	},
	merchantVerified: (entryKey) => set({ merchantAttempts: 0, verifiedKey: entryKey }),
	registerDelivery: ({ supportName, maskedDocument, maskedPhone, yellow, offline }) => {
		const receipt: Receipt = { code: receiptCode(), time: clockTime(), maskedPhone };
		set((state) => ({
			deliveriesToday: state.deliveriesToday + 1,
			yellowUsed: state.yellowUsed + (yellow ? 1 : 0),
			lastReceipt: receipt,
			yellow: emptyYellow,
			verifiedKey: null,
			pending: offline
				? [{ receipt: receipt.code, supportName, maskedDocument, time: receipt.time, state: 'sealed' }, ...state.pending]
				: state.pending,
		}));
	},

	pendingSent: (receipts) => set((state) => ({ pending: state.pending.filter((p) => !receipts.includes(p.receipt)) })),
	endWorkday: () => set({ ...useFuncionarioStore.getInitialState(), screen: 'F01', depth: get().depth, navMode: 'replace' }),
	showNotice: (notice) => set({ notice }),
	clearNotice: () => set({ notice: null }),

	hydrate: (partial) => set(partial),
}));
