import { create } from 'zustand';

import { LOGIN_CODE_TTL_SECONDS, LOGIN_LOCK_SECONDS, MAX_ATTEMPTS } from './auth';
import type { LoginInput, SearchInput } from './schemas';
import type { ScreenId } from './screens';

/** F14b: el comerciante queda bloqueado 2 horas. */
export const MERCHANT_LOCK_SECONDS = 2 * 60 * 60;

export type PendingState = 'sealed' | 'sending' | 'alert';

/** Entrega guardada en el celular que espera envío (F15, F18). */
export interface PendingDelivery {
	receipt: string;
	supportName: string;
	documentNumber: string;
	time: string;
	state: PendingState;
}

export interface Receipt {
	code: string;
	time: string;
	phone: string;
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

	login: LoginInput | null;
	loginAttempts: number;
	codeExpiresAt: number;
	loginLockedUntil: number;

	pin: string | null;
	pinAttempts: number;
	sessionStarted: boolean;

	lookup: SearchInput | null;
	yellow: YellowDecision;
	merchantAttempts: number;
	merchantLockedUntil: number;

	deliveriesToday: number;
	yellowUsed: number;
	pending: PendingDelivery[];
	lastReceipt: Receipt | null;

	/** `replace`: no deja la pantalla actual en el historial (errores, pasos que no se repiten). */
	navigate: (screen: ScreenId, options?: { replace?: boolean }) => void;
	/** Llamado por el router cuando cambia el hash (atrás/adelante del navegador). */
	syncFromHistory: (screen: ScreenId, depth: number) => void;

	startLogin: (input: LoginInput) => void;
	failLoginCode: () => 'retry' | 'locked';
	completeLogin: () => void;

	setPin: (pin: string) => void;
	failPin: () => 'retry' | 'locked';
	resetPinAttempts: () => void;
	lock: () => void;
	unlock: () => void;
	startWorkday: () => void;

	setLookup: (lookup: SearchInput) => void;
	setYellow: (decision: Partial<YellowDecision>) => void;
	failMerchantCode: () => 'retry' | 'locked';
	registerDelivery: (delivery: { supportName: string; documentNumber: string; phone: string; yellow: boolean; offline: boolean }) => void;

	/** Rellena el estado para entrar por enlace directo (`/app#F09`). Solo demo. */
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
	loginAttempts: 0,
	codeExpiresAt: 0,
	loginLockedUntil: 0,

	pin: null,
	pinAttempts: 0,
	sessionStarted: false,

	lookup: null,
	yellow: emptyYellow,
	merchantAttempts: 0,
	merchantLockedUntil: 0,

	deliveriesToday: 0,
	yellowUsed: 0,
	pending: [],
	lastReceipt: null,

	navigate: (screen, options) =>
		set((state) =>
			options?.replace
				? { screen, navMode: 'replace' }
				: { screen, depth: state.depth + 1, navMode: 'push' },
		),
	syncFromHistory: (screen, depth) => set({ screen, depth, navMode: 'replace' }),

	startLogin: (input) =>
		set({ login: input, loginAttempts: 0, codeExpiresAt: secondsFromNow(LOGIN_CODE_TTL_SECONDS) }),
	failLoginCode: () => {
		const attempts = get().loginAttempts + 1;
		if (attempts >= MAX_ATTEMPTS) {
			set({ loginAttempts: 0, login: null, loginLockedUntil: secondsFromNow(LOGIN_LOCK_SECONDS) });
			return 'locked';
		}
		set({ loginAttempts: attempts });
		return 'retry';
	},
	completeLogin: () => set({ loginAttempts: 0 }),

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
	startWorkday: () => set({ sessionStarted: true }),

	setLookup: (lookup) => set({ lookup, yellow: emptyYellow, merchantAttempts: 0 }),
	setYellow: (decision) => set((state) => ({ yellow: { ...state.yellow, ...decision } })),
	failMerchantCode: () => {
		const attempts = get().merchantAttempts + 1;
		if (attempts >= MAX_ATTEMPTS) {
			set({ merchantAttempts: 0, merchantLockedUntil: secondsFromNow(MERCHANT_LOCK_SECONDS) });
			return 'locked';
		}
		set({ merchantAttempts: attempts });
		return 'retry';
	},
	registerDelivery: ({ supportName, documentNumber, phone, yellow, offline }) => {
		const receipt: Receipt = { code: receiptCode(), time: clockTime(), phone };
		set((state) => ({
			deliveriesToday: state.deliveriesToday + 1,
			yellowUsed: state.yellowUsed + (yellow ? 1 : 0),
			lastReceipt: receipt,
			yellow: emptyYellow,
			pending: offline
				? [{ receipt: receipt.code, supportName, documentNumber, time: receipt.time, state: 'sealed' }, ...state.pending]
				: state.pending,
		}));
	},

	hydrate: (partial) => set(partial),
}));
