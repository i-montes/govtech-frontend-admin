import { people, unknownDocument } from '@/mocks/people';
import { workday } from '@/mocks/workday';
import { LOGIN_CODE_TTL_SECONDS, LOGIN_LOCK_SECONDS } from './auth';
import type { LoginInput, SearchInput } from './schemas';
import type { ScreenId } from './screens';
import { MERCHANT_LOCK_SECONDS, useFuncionarioStore, type FuncionarioState, type PendingDelivery } from './store';

/*
 * Solo demo: entrar por `/app#F09` deja la app en el estado de esa pantalla,
 * para presentarla o compararla con su PNG sin recorrer el flujo entero.
 */

/** PIN que queda creado al entrar por enlace directo a una pantalla con sesión. */
export const DEMO_PIN = '1234';

const officerLogin: LoginInput = {
	documentType: 'cc',
	documentNumber: workday.officer.documentNumber,
	issueDate: workday.officer.issueDate,
};

function lookupOf(documentNumber: string): SearchInput {
	const person = people.find((p) => p.documentNumber === documentNumber);
	return { documentType: person?.documentType ?? 'cc', documentNumber };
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

const session = { login: officerLogin, pin: DEMO_PIN, sessionStarted: true, yellowUsed: 1 };

const seeds: Record<ScreenId, () => Partial<FuncionarioState>> = {
	F01: () => ({}),
	F02: () => ({ login: officerLogin, codeExpiresAt: seconds(LOGIN_CODE_TTL_SECONDS - 1) }),
	F02b: () => ({ login: officerLogin, loginAttempts: 1, codeExpiresAt: seconds(192) }),
	F02c: () => ({ loginLockedUntil: seconds(LOGIN_LOCK_SECONDS - 1) }),
	F04: () => ({ login: officerLogin }),
	F04b: () => ({ ...session, lockedFrom: 'F06' }),
	F04c: () => ({ ...session, pin: null, pinAttempts: 3 }),
	F05: () => ({ login: officerLogin, pin: DEMO_PIN }),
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
	hydrate({ ...seeds[screen](), screen, depth: 0, navMode: 'replace' });
}
