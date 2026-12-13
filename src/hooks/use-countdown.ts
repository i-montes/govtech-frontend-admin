import { useEffect, useState } from 'react';

/** Segundos que faltan desde `initialSeconds` hasta 0, bajando cada segundo. */
export function useCountdown(initialSeconds: number): number {
	const [seconds, setSeconds] = useState(initialSeconds);

	useEffect(() => {
		setSeconds(initialSeconds);
		if (initialSeconds <= 0) return;
		const endsAt = Date.now() + initialSeconds * 1000;
		// Se calcula contra la hora de fin para no acumular retraso si el navegador frena el intervalo.
		const id = window.setInterval(() => {
			const left = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
			setSeconds(left);
			if (left === 0) window.clearInterval(id);
		}, 1000);
		return () => window.clearInterval(id);
	}, [initialSeconds]);

	return seconds;
}
