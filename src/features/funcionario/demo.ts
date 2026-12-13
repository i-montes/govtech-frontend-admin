import { maskPhone } from '@/lib/mask';
import { demoLookups } from '@/mocks/operator-api';
import { workday } from '@/mocks/workday';
import { LOGIN_CODE_TTL_SECONDS, MAX_ATTEMPTS, setSession, type CodeRequest } from './auth';
import { findEntryKey, loadWorkday } from './data';
import type { LoginInput } from './schemas';
import type { ScreenId } from './screens';
import { MERCHANT_LOCK_SECONDS, useFuncionarioStore, type FuncionarioState, type Lookup, type PendingDelivery } from './store';

/*
 * Solo demo: entrar por `/app/resultado/amarillo/` deja la app en el estado de esa pantalla,
 * para presentarla o compararla con su PNG sin recorrer el flujo entero.
 */

/** PIN que queda creado al entrar por enlace directo a una pantalla con sesión. */
export const DEMO_PIN = '1234';

/** Sesión que simula haber verificado el código, para los enlaces directos. */
const demoSession = {
	token: 'vso_demo',
	expiresAt: Date.now() + 8 * 60 * 60 * 1000,
	user: { name: workday.officer.fullName, entity: 'Alcaldía de Cali' },
	workdayId: 'jornada-demo',
};

const officerLogin: LoginInput = {
	documentType: 'CC',
	documentNumber: workday.officer.documentNumber,
	issueDate: workday.officer.issueDate,
};

type DemoLookups = Record<keyof typeof demoLookups, Lookup>;

const samplePending: PendingDelivery[] = [
	{ receipt: 'E-7F3A', supportName: 'Mercado', maskedDocument: '···· 4567', time: '10:42', state: 'sealed' },
	{ receipt: 'E-91B0', supportName: 'Mercado', maskedDocument: '···· 1290', time: '10:37', state: 'sending' },
	{ receipt: 'E-22C1', supportName: 'Mercado', maskedDocument: '···· 8833', time: '10:31', state: 'alert' },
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

const seeds: Record<ScreenId, (lookups: DemoLookups) => Partial<FuncionarioState>> = {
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
	F08: (l) => ({ ...session, lookup: l.green }),
	F09: (l) => ({ ...session, lookup: l.yellowCompat }),
	F09b: (l) => ({ ...session, lookup: l.yellowIdentity, yellow: { reason: 'id-checked', otherText: '' } }),
	F10: (l) => ({ ...session, lookup: l.red }),
	F11: (l) => ({ ...session, lookup: l.red }),
	F12: (l) => ({ ...session, lookup: l.unknown }),
	F13: (l) => ({ ...session, lookup: l.unknown }),
	F14: (l) => ({ ...session, lookup: l.green }),
	F14b: (l) => ({
		...session,
		lookup: l.green,
		merchantLocks: l.green.entryKey ? { [l.green.entryKey]: seconds(MERCHANT_LOCK_SECONDS - 1) } : {},
	}),
	F15: (l) => ({ ...session, lookup: l.green, pending: samplePending.slice(0, 2) }),
	F16: (l) => ({ ...session, lookup: l.green, verifiedKey: l.green.entryKey }),
	F17: (l) => ({
		...session,
		lookup: l.green,
		deliveriesToday: 1,
		lastReceipt: { code: 'E-7F3A', time: '10:42', maskedPhone: '··· 4521' },
	}),
	F18: () => ({ ...session, pending: samplePending }),
	F19: () => ({ ...session, pending: samplePending }),
};

/** Deja el store como si se hubiera llegado a `screen` recorriendo el flujo. */
export async function seedScreen(screen: ScreenId) {
	await loadWorkday();
	const entries = await Promise.all(
		Object.entries(demoLookups).map(async ([name, lookup]) => [name, { ...lookup, entryKey: await findEntryKey(lookup) }]),
	);
	const lookups = Object.fromEntries(entries) as DemoLookups;
	const { hydrate } = useFuncionarioStore.getState();
	const seed = seeds[screen](lookups);
	if (seed.authenticated) setSession(demoSession);
	hydrate({ ...seed, screen, depth: 0, navMode: 'replace' });
}
