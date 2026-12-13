import { useEffect } from 'react';

import { publicScreens, type ScreenId } from './screens';
import { useFuncionarioStore } from './store';

/** F04b: la app se bloquea sola a los 3 minutos sin uso o si sales de ella. */
const IDLE_MS = 3 * 60 * 1000;

const neverLock: ReadonlyArray<ScreenId> = [...publicScreens, 'F04', 'F04b', 'F04c', 'F05'];

export function useAutoLock() {
	const screen = useFuncionarioStore((s) => s.screen);
	const sessionStarted = useFuncionarioStore((s) => s.sessionStarted);
	const hasPin = useFuncionarioStore((s) => s.pin !== null);
	const lock = useFuncionarioStore((s) => s.lock);

	const active = sessionStarted && hasPin && !neverLock.includes(screen);

	useEffect(() => {
		if (!active) return;
		let timer = window.setTimeout(lock, IDLE_MS);
		const restart = () => {
			window.clearTimeout(timer);
			timer = window.setTimeout(lock, IDLE_MS);
		};
		const onVisibility = () => {
			if (document.visibilityState === 'hidden') lock();
		};
		const events = ['pointerdown', 'keydown', 'scroll'] as const;
		events.forEach((name) => window.addEventListener(name, restart, { passive: true }));
		document.addEventListener('visibilitychange', onVisibility);
		return () => {
			window.clearTimeout(timer);
			events.forEach((name) => window.removeEventListener(name, restart));
			document.removeEventListener('visibilitychange', onVisibility);
		};
	}, [active, lock]);
}
