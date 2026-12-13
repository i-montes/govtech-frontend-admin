import { demoCodes, workday } from '@/mocks/workday';
import type { LoginInput } from './schemas';

/*
 * Interfaz del inicio de sesión del funcionario: documento + fecha de expedición
 * → código por WhatsApp o SMS. Hoy responde con datos de prueba.
 *
 * Fase 5: reemplazar `mockAuth` por una implementación sobre el cliente de Better
 * Auth (`@/lib/auth/client`). El método de login está pendiente de definir con el
 * backend (AGENTS.md §7), por eso las pantallas solo conocen esta interfaz.
 * Los bloqueos por intentos aquí son de UX: el bloqueo real lo aplica el backend.
 */

export const MAX_ATTEMPTS = 3;
/** F02: el código vence en 5 minutos. */
export const LOGIN_CODE_TTL_SECONDS = 5 * 60;
/** F02c: bloqueo temporal tras 3 intentos fallidos. */
export const LOGIN_LOCK_SECONDS = 3 * 60;

export type VerifyResult = 'ok' | 'invalid';

export interface OfficerAuth {
	/** Pide el código. No revela si los datos existen: siempre responde igual. */
	requestCode(input: LoginInput): Promise<{ maskedPhoneSource: string }>;
	/** Valida datos + código juntos, para no decir cuál dato falló. */
	verifyCode(input: LoginInput, code: string): Promise<VerifyResult>;
}

/**
 * Demo: acepta cualquier documento y fecha con formato válido; solo el código
 * decide, para poder mostrar el éxito y el error sin memorizar datos.
 */
export const mockAuth: OfficerAuth = {
	async requestCode() {
		return { maskedPhoneSource: workday.officer.phone };
	},
	async verifyCode(_input, code) {
		return code === demoCodes.login ? 'ok' : 'invalid';
	},
};

export const officerAuth: OfficerAuth = mockAuth;
