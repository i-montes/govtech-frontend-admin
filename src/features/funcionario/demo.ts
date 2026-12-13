import { people, unknownDocument } from '@/mocks/people';
import { maskPhone } from '@/lib/mask';
import { workday } from '@/mocks/workday';
import { LOGIN_CODE_TTL_SECONDS, MAX_ATTEMPTS, setSession, type CodeRequest } from './auth';
import type { LoginInput, SearchInput } from './schemas';
import type { ScreenId } from './screens';
import { MERCHANT_LOCK_SECONDS, useFuncionarioStore, type FuncionarioState, type PendingDelivery } from './store';

/*
 * Solo demo: entrar por `/app#F09` deja la app en el estado de esa pantalla,
 * para presentarla o compararla con su PNG sin recorrer el flujo entero.
 */

/** PIN que queda creado al entrar por enlace directo a una pantalla con sesión. */
export const DEMO_PIN = '1234';

/** Sesión que simula haber verificado el código, para los enlaces directos. */
const demoSession = {
	token: 'vso_demo',
	expiresAt: Date.now() + 8 * 60 * 60 * 1000,
	user: { name: workday.officer.fullName, entity: workday.point.entity },
	workdayId: 'jornada-demo',
};

const officerLogin: LoginInput = {
	documentType: 'CC',
	documentNumber: workday.officer.documentNumber,
	issueDate: workday.officer.issueDate,
};

function lookupOf(documentNumber: string): SearchInput {
	const person = people.find((p) => p.documentNumber === documentNumber);
	return { documentType: person?.documentType ?? 'CC', documentNumber };
}

const green = lookupOf('1012344567');
const yellowCompat = lookupOf('52880921');
const yellowIdentity = lookupOf('1144031290');
const red = lookupOf('1130443310');
const unknown = lookupOf(unknownDocument);

const samplePending: PendingDelivery[] = [
	{ receipt: 'E-7F3A', supportName: 'Mercado', documentNumber: '1012344567', time: '10:42', state: 'sealed' },
	{ receipt: 'E-91B0', supportName: 'Mercado', documentNumber: '1144031290', time: '10:37', state: 'sending' },
	{ receipt: 'E-22C1', supportName: 'Mercado', documentNumber: '30118833', time: '10:31', state: 'alert' },
];

function seconds(n: number): number {
	return Date.now() + n * 1000;
}

function codeRequest(secondsLeft: number): CodeRequest {
	return {
		requestId: 'demo-solicitud',
		maskedPhone: maskPhone(workday.officer.phone),
		channel: 'whatsapp',
		expiresAt: seconds(secondsLeft),
		maxAttempts: MAX_ATTEMPTS,
	};
}

const signedIn = { login: officerLogin, authenticated: true };
const session = { ...signedIn, pin: DEMO_PIN, sessionStarted: true, yellowUsed: 1 };

const seeds: Record<ScreenId, () => Partial<FuncionarioState>> = {
	F01: () => ({}),
	F02: () => ({ login: officerLogin, codeRequest: codeRequest(LOGIN_CODE_TTL_SECONDS - 1) }),
	F02b: () => ({ login: officerLogin, codeRequest: codeRequest(192), attemptsLeft: MAX_ATTEMPTS - 1 }),
	F02c: () => ({ login: officerLogin, rateLimitedUntil: seconds(59) }),
	F03: () => ({ login: officerLogin }),
	F04: () => signedIn,
	F04b: () => ({ ...session, lockedFrom: 'F06' }),
	F04c: () => ({ ...session, pin: null, pinAttempts: 3 }),
	F05: () => ({ ...signedIn, pin: DEMO_PIN }),
	F06: () => session,
	F07: () => session,
	F08: () => ({ ...session, lookup: green }),
	F09: () => ({ ...session, lookup: yellowCompat }),
	F09b: () => ({ ...session, lookup: yellowIdentity, yellow: { reason: 'id-checked', otherText: '' } }),
	F10: () => ({ ...session, lookup: red }),
	F11: () => ({ ...session, lookup: red }),
	F12: () => ({ ...session, lookup: unknown }),
	F13: () => ({ ...session, lookup: unknown }),
	F14: () => ({ ...session, lookup: green }),
	F14b: () => ({ ...session, lookup: green, merchantLockedUntil: seconds(MERCHANT_LOCK_SECONDS - 1) }),
	F15: () => ({ ...session, lookup: green, pending: samplePending.slice(0, 2) }),
	F16: () => ({ ...session, lookup: green }),
	F17: () => ({
		...session,
		lookup: green,
		deliveriesToday: 1,
		lastReceipt: { code: 'E-7F3A', time: '10:42', phone: people[0]?.phone ?? '' },
	}),
	F18: () => ({ ...session, pending: samplePending }),
	F19: () => ({ ...session, pending: samplePending }),
};

/** Deja el store como si se hubiera llegado a `screen` recorriendo el flujo. */
export function seedScreen(screen: ScreenId) {
	const { hydrate } = useFuncionarioStore.getState();
	const seed = seeds[screen]();
	if (seed.authenticated) setSession(demoSession);
	hydrate({ ...seed, screen, depth: 0, navMode: 'replace' });
}
