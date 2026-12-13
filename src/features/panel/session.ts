import { z } from 'zod';

import type { PanelRole, PanelSession } from './auth';

/*
 * Cada pantalla del panel es una página de Astro, así que el token no puede vivir
 * solo en memoria. Va en sessionStorage: se borra al cerrar la pestaña y vence a
 * las 8 horas, como la sesión del backend. Al abrir cada pantalla se confirma con
 * GET /panel/sesion (panel-shell.tsx).
 */

const KEY = 'veridia-panel-sesion';

const storedSchema = z.object({
	token: z.string().startsWith('vsp_'),
	expiresAt: z.number(),
	user: z.object({
		name: z.string(),
		role: z.enum(['entidad', 'veeduria']),
		entity: z.object({ id: z.string(), name: z.string() }).nullable(),
	}),
});

export function savePanelSession(session: PanelSession) {
	sessionStorage.setItem(KEY, JSON.stringify(session));
}

/** La sesión guardada en esta pestaña, o `null` si no hay, está dañada o venció. */
export function loadPanelSession(now = Date.now()): PanelSession | null {
	const raw = sessionStorage.getItem(KEY);
	if (!raw) return null;
	let parsed: unknown;
	try {
		parsed = JSON.parse(raw);
	} catch {
		clearPanelSession();
		return null;
	}
	const result = storedSchema.safeParse(parsed);
	if (!result.success || now >= result.data.expiresAt) {
		clearPanelSession();
		return null;
	}
	return result.data;
}

export function clearPanelSession() {
	sessionStorage.removeItem(KEY);
}

/** Primera pantalla de cada rol al ingresar. */
export const roleHome: Record<PanelRole, string> = {
	entidad: '/panel/entidad/pagos',
	veeduria: '/panel/veeduria/bandeja',
};

export const PANEL_LOGIN = '/panel/ingreso';
