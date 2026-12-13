import { useEffect, useLayoutEffect, useState, type ComponentType } from 'react';

import { seedScreen } from '../demo';
import { isScreenId, publicScreens, type ScreenId } from '../screens';
import { useFuncionarioStore } from '../store';
import { useAutoLock } from '../use-auto-lock';
import { DevicePendingScreen } from './screens/device-pending-screen';
import { DownloadScreen } from './screens/download-screen';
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
	const navigate = useFuncionarioStore((s) => s.navigate);
	const syncFromHistory = useFuncionarioStore((s) => s.syncFromHistory);
	const [ready, setReady] = useState(false);

	useAutoLock();

	// Arranque: el hash decide la pantalla inicial y su estado de demo.
	useLayoutEffect(() => {
		seedScreen(screenFromHash() ?? 'F01');
		setReady(true);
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

	if (!ready) return null;
	const Screen = screens[screen];
	return Screen ? <Screen /> : <LoginScreen />;
}
