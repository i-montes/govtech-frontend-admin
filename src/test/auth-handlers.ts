import { http, HttpResponse } from 'msw';
import { API_URL } from './server';

const AUTH = `${API_URL}/api/auth`;

export const fakeUser = {
	id: 'u1',
	name: 'Ana Pérez',
	email: 'ana@gov.co',
	emailVerified: true,
	image: null,
	createdAt: '2026-01-01T00:00:00.000Z',
	updatedAt: '2026-01-01T00:00:00.000Z',
};

export const fakeSession = {
	id: 's1',
	userId: 'u1',
	token: 't',
	expiresAt: '2099-01-01T00:00:00.000Z',
	createdAt: '2026-01-01T00:00:00.000Z',
	updatedAt: '2026-01-01T00:00:00.000Z',
};

/** Respuestas del servidor de Better Auth (vive en el backend). */
export const authHandlers = {
	signedIn: () => http.get(`${AUTH}/get-session`, () => HttpResponse.json({ user: fakeUser, session: fakeSession })),
	signedOut: () => http.get(`${AUTH}/get-session`, () => HttpResponse.json(null)),
	signInOk: () =>
		http.post(`${AUTH}/sign-in/email`, () => HttpResponse.json({ redirect: false, token: 't', user: fakeUser })),
	signInFails: (message = 'Correo o contraseña incorrectos') =>
		http.post(`${AUTH}/sign-in/email`, () => HttpResponse.json({ code: 'INVALID_EMAIL_OR_PASSWORD', message }, { status: 401 })),
};
