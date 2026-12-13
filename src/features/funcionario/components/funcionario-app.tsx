import { useEffect, useState, type ComponentType } from 'react';

import { seedScreen } from '../demo';
import { isScreenId, lookupScreens, publicScreens, type ScreenId } from '../screens';
import { useFuncionarioStore } from '../store';
import { useAutoLock } from '../use-auto-lock';
import { useAutoSendPending } from '../use-send-pending';
import { DevicePendingScreen } from './screens/device-pending-screen';
import { GreenScreen } from './screens/green-screen';
import { MerchantLockedScreen } from './screens/merchant-locked-screen';
import { ReceiptScreen } from './screens/receipt-screen';
import { RegisterScreen } from './screens/register-screen';
import { VerifyScreen } from './screens/verify-screen';
import { PreregisterScreen } from './screens/preregister-screen';
import { PreregisteredScreen } from './screens/preregistered-screen';
import { RedScreen } from './screens/red-screen';
import { ReportScreen } from './screens/report-screen';
import { SearchScreen } from './screens/search-screen';
import { YellowScreen } from './screens/yellow-screen';
import { DownloadScreen } from './screens/download-screen';
import { EndWorkdayScreen } from './screens/end-workday-screen';
import { OfflineDeliveryScreen } from './screens/offline-delivery-screen';
import { PendingScreen } from './screens/pending-screen';
import { LoginCodeScreen } from './screens/login-code-screen';
import { LoginLockedScreen } from './screens/login-locked-screen';
import { LoginScreen } from './screens/login-screen';
import { PinCreateScreen } from './screens/pin-create-screen';
import { PinLockedScreen } from './screens/pin-locked-screen';
import { PinUnlockScreen } from './screens/pin-unlock-screen';
import { WorkdayScreen } from './screens/workday-screen';

const screens: Partial<Record<ScreenId, ComponentType>> = {
	F01: LoginScreen,
	F02: LoginCodeScreen,
	F02b: LoginCodeScreen,
	F02c: LoginLockedScreen,
	F03: DevicePendingScreen,
	F04: PinCreateScreen,
	F04b: PinUnlockScreen,
	F04c: PinLockedScreen,
	F05: DownloadScreen,
	F06: WorkdayScreen,
	F07: SearchScreen,
	F08: GreenScreen,
	F09: YellowScreen,
	F09b: YellowScreen,
	F10: RedScreen,
	F11: ReportScreen,
	F12: PreregisterScreen,
	F13: PreregisteredScreen,
	F14: VerifyScreen,
	F14b: MerchantLockedScreen,
	F15: OfflineDeliveryScreen,
	F16: RegisterScreen,
	F17: ReceiptScreen,
	F18: PendingScreen,
	F19: EndWorkdayScreen,
};

function screenFromHash(): ScreenId | null {
	const id = window.location.hash.slice(1);
	return isScreenId(id) ? id : null;
}

function depthFromHistory(): number {
	const state: unknown = window.history.state;
	return state && typeof state === 'object' && 'depth' in state && typeof state.depth === 'number' ? state.depth : 0;
}

/**
 * App del funcionario: una sola isla con la pantalla actual en el store.
 * El hash (`#F06`) refleja la pantalla para que funcionen atrás/adelante y los
 * enlaces directos de la demo.
 */
export function FuncionarioApp() {
	const screen = useFuncionarioStore((s) => s.screen);
	const depth = useFuncionarioStore((s) => s.depth);
	const navMode = useFuncionarioStore((s) => s.navMode);
	const authenticated = useFuncionarioStore((s) => s.authenticated);
	const hasLookup = useFuncionarioStore((s) => s.lookup !== null);
	const navigate = useFuncionarioStore((s) => s.navigate);
	const syncFromHistory = useFuncionarioStore((s) => s.syncFromHistory);
	const [ready, setReady] = useState(false);

	useAutoLock();
	useAutoSendPending();

	// Arranque: descarga la jornada (en memoria) y el hash decide la pantalla inicial y su estado de demo.
	useEffect(() => {
		let active = true;
		void seedScreen(screenFromHash() ?? 'F01').then(() => {
			if (active) setReady(true);
		});
		return () => {
			active = false;
		};
	}, []);

	// Store → historial del navegador.
	useEffect(() => {
		if (!ready) return;
		const url = `#${screen}`;
		if (navMode === 'push' && window.location.hash !== url) window.history.pushState({ depth }, '', url);
		else window.history.replaceState({ depth }, '', url);
		window.scrollTo(0, 0);
	}, [ready, screen, depth, navMode]);

	// Historial del navegador → store (atrás/adelante o hash escrito a mano).
	useEffect(() => {
		const onPopState = () => {
			const next = screenFromHash();
			if (next) syncFromHistory(next, depthFromHistory());
		};
		window.addEventListener('popstate', onPopState);
		return () => window.removeEventListener('popstate', onPopState);
	}, [syncFromHistory]);

	// Barrera de UX: sin sesión solo se ven las pantallas públicas. El backend valida el token en cada petición.
	useEffect(() => {
		if (ready && !authenticated && !publicScreens.includes(screen)) navigate('F01', { replace: true });
	}, [ready, authenticated, screen, navigate]);

	// Las pantallas de resultado y entrega necesitan una persona consultada en F07.
	useEffect(() => {
		if (ready && authenticated && !hasLookup && lookupScreens.includes(screen)) navigate('F07', { replace: true });
	}, [ready, authenticated, hasLookup, screen, navigate]);

	if (!ready) return null;
	const Screen = screens[screen];
	return Screen ? <Screen /> : <LoginScreen />;
}
