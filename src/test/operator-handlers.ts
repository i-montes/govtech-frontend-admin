import { http, HttpResponse } from 'msw';

import { createMockAuth } from '@/features/funcionario/auth';
import { documentTypeSchema } from '@/features/funcionario/schemas';
import { API_URL } from './server';

/*
 * Backend simulado de /operador/sesion (docs/api.md, "App del operador"). Usa la
 * demo del ingreso como lógica del servidor (intentos, vencimiento, límite por
 * minuto, dispositivo pendiente) y responde HTTP con la forma real, así las pruebas
 * recorren httpOfficerAuth y apiFetch de verdad.
 */

const rateLimited = () =>
	HttpResponse.json({ error: { codigo: 'limite_sesion' } }, { status: 429, headers: { 'Retry-After': '60' } });
const invalidData = () => HttpResponse.json({ error: { codigo: 'datos_invalidos' } }, { status: 400 });

export interface OperatorBackend {
	/** Cuerpos recibidos, para comprobar lo que envía la app. */
	requests: { path: string; body: unknown; authorization: string | null }[];
}

/** Un backend nuevo por llamada: cada prueba empieza sin códigos ni sesiones. */
export function operatorHandlers(record?: OperatorBackend) {
	const backend = createMockAuth();
	const log = (path: string, body: unknown, request: { headers: Headers }) =>
		record?.requests.push({ path, body, authorization: request.headers.get('authorization') });

	return [
		http.post(`${API_URL}/operador/sesion/codigo`, async ({ request }) => {
			const body = (await request.json()) as Record<string, unknown>;
			log('codigo', body, request);
			const type = documentTypeSchema.safeParse(body.tipo_documento);
			if (!type.success || typeof body.numero !== 'string' || typeof body.fecha_expedicion !== 'string') {
				return invalidData();
			}
			const result = await backend.requestCode({
				documentType: type.data,
				documentNumber: body.numero,
				issueDate: body.fecha_expedicion,
			});
			if (result.status === 'rate-limited') return rateLimited();
			return HttpResponse.json(
				{
					solicitud: result.requestId,
					celular: result.maskedPhone,
					canal: result.channel,
					expira_en: new Date(result.expiresAt).toISOString(),
					intentos_max: result.maxAttempts,
				},
				{ status: 202 },
			);
		}),
		http.post(`${API_URL}/operador/sesion/verificar`, async ({ request }) => {
			const body = (await request.json()) as Record<string, unknown>;
			log('verificar', body, request);
			if (typeof body.dispositivo !== 'string' || !/^[A-Za-z0-9_-]{22,64}$/.test(body.dispositivo)) return invalidData();
			const result = await backend.verifyCode({
				requestId: String(body.solicitud),
				code: String(body.codigo),
				deviceId: body.dispositivo,
			});
			if (result.status === 'rate-limited') return rateLimited();
			if (result.status === 'pending-approval') return HttpResponse.json({ estado: 'pendiente_aprobacion' }, { status: 202 });
			if (result.status === 'invalid') {
				return HttpResponse.json(
					{
						error: { codigo: 'codigo_invalido', mensaje: 'Datos o código incorrectos.' },
						intentos_restantes: result.attemptsLeft,
					},
					{ status: 401 },
				);
			}
			return HttpResponse.json({
				token: result.session.token,
				expira_en: new Date(result.session.expiresAt).toISOString(),
				usuario: { nombre: result.session.user.name, entidad: result.session.user.entity },
				jornada: result.session.workdayId ? { id: result.session.workdayId } : null,
			});
		}),
		http.post(`${API_URL}/operador/sesion/cerrar`, ({ request }) => {
			log('cerrar', null, request);
			if (!request.headers.get('authorization')?.startsWith('Bearer vso_')) {
				return HttpResponse.json({ error: { codigo: 'sesion_invalida' } }, { status: 401 });
			}
			return new HttpResponse(null, { status: 204 });
		}),
	];
}
