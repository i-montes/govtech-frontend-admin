import { http, HttpResponse } from 'msw';

import { createDemoPanelAuth, type PanelUser } from '@/features/panel/auth';
import { API_URL } from './server';

/*
 * Backend simulado de /panel (docs/api.md, "Panel"). Usa la demo del ingreso como
 * lógica del servidor (intentos, vencimiento, límite por minuto) y responde HTTP
 * con la forma real, así las pruebas recorren httpPanelAuth y apiFetch de verdad.
 */

function toApiUser(user: PanelUser) {
	return {
		nombre: user.name,
		rol: user.role === 'veeduria' ? 'veeduria' : 'funcionario',
		entidad: user.entity ? { id: user.entity.id, nombre: user.entity.name, nit: '890399011-3' } : null,
	};
}

const unauthorized = () =>
	HttpResponse.json({ error: { codigo: 'sesion_invalida', mensaje: 'Sesión ausente o vencida.' } }, { status: 401 });
const rateLimited = () =>
	HttpResponse.json({ error: { codigo: 'limite_sesion' } }, { status: 429, headers: { 'Retry-After': '60' } });

/** Un backend nuevo por llamada: cada prueba empieza sin códigos ni sesiones. */
export function panelHandlers() {
	const backend = createDemoPanelAuth(Date.now, { restoreFromTab: false });
	const bearer = (request: { headers: Headers }) => request.headers.get('authorization')?.replace(/^Bearer /, '') ?? '';

	return [
		http.post(`${API_URL}/panel/sesion/codigo`, async ({ request }) => {
			const body = (await request.json()) as { correo?: unknown };
			if (typeof body.correo !== 'string') return HttpResponse.json({ error: { codigo: 'datos_invalidos' } }, { status: 400 });
			const result = await backend.requestCode(body.correo);
			if (result.status === 'rate-limited') return rateLimited();
			return HttpResponse.json(
				{
					solicitud: result.requestId,
					enviado_a: { correo: result.sentTo.email, celular: result.sentTo.phone },
					expira_en: new Date(result.expiresAt).toISOString(),
					intentos_max: result.maxAttempts,
				},
				{ status: 202 },
			);
		}),
		http.post(`${API_URL}/panel/sesion/verificar`, async ({ request }) => {
			const body = (await request.json()) as { solicitud?: unknown; codigo?: unknown };
			const result = await backend.verifyCode({ requestId: String(body.solicitud), code: String(body.codigo) });
			if (result.status === 'rate-limited') return rateLimited();
			if (result.status === 'invalid') {
				return HttpResponse.json(
					{
						error: { codigo: 'codigo_invalido', mensaje: 'Correo o código incorrectos.' },
						intentos_restantes: result.attemptsLeft,
					},
					{ status: 401 },
				);
			}
			return HttpResponse.json({
				token: result.session.token,
				expira_en: new Date(result.session.expiresAt).toISOString(),
				usuario: toApiUser(result.session.user),
			});
		}),
		http.get(`${API_URL}/panel/sesion`, async ({ request }) => {
			const session = await backend.getSession(bearer(request));
			if (!session) return unauthorized();
			return HttpResponse.json({ usuario: toApiUser(session.user), expira_en: new Date(session.expiresAt).toISOString() });
		}),
		http.post(`${API_URL}/panel/sesion/cerrar`, async ({ request }) => {
			await backend.closeSession(bearer(request));
			return new HttpResponse(null, { status: 204 });
		}),
	];
}
