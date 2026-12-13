import { useEffect } from 'react';

import { sendPendingDeliveries } from './data';
import { useFuncionarioStore } from './store';

/** Envía la cola de entregas guardadas sin señal y quita las que el servidor recibió. Devuelve cuántas salieron. */
export async function sendPendingQueue(): Promise<number> {
	const { pending, pendingSent } = useFuncionarioStore.getState();
	if (pending.length === 0) return 0;
	const sent = await sendPendingDeliveries(pending.map((p) => p.receipt));
	pendingSent(sent);
	return sent.length;
}

/** "Se envían solas cuando vuelva la señal": al reconectar, envía la cola. */
export function useAutoSendPending() {
	const authenticated = useFuncionarioStore((s) => s.authenticated);

	useEffect(() => {
		if (!authenticated) return;
		const onOnline = () => void sendPendingQueue();
		window.addEventListener('online', onOnline);
		return () => window.removeEventListener('online', onOnline);
	}, [authenticated]);
}
