import { useEffect, useState } from 'react';

function secondsUntil(endsAt: number): number {
	return Math.max(0, Math.round((endsAt - Date.now()) / 1000));
}

/** Segundos que faltan hasta `endsAt` (ms desde epoch), actualizados cada segundo. */
export function useCountdown(endsAt: number): number {
	const [seconds, setSeconds] = useState(() => secondsUntil(endsAt));

	useEffect(() => {
		setSeconds(secondsUntil(endsAt));
		if (secondsUntil(endsAt) === 0) return;
		// Se calcula contra la hora de fin para no acumular retraso si el navegador frena el intervalo.
		const id = window.setInterval(() => {
			const left = secondsUntil(endsAt);
			setSeconds(left);
			if (left === 0) window.clearInterval(id);
		}, 1000);
		return () => window.clearInterval(id);
	}, [endsAt]);

	return seconds;
}
