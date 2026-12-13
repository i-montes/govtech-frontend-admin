import { useState } from 'react';

import { Badge } from '@/components/veridia/badge';
import { Button } from '@/components/veridia/button';
import { useOnlineStatus } from '@/hooks/use-online-status';
import type { PendingState } from '../../store';
import { useFuncionarioStore } from '../../store';
import { sendPendingQueue } from '../../use-send-pending';
import { InfoCard } from '../info-card';
import { ScreenFrame } from '../screen-frame';

const stateLabel: Record<Exclude<PendingState, 'alert'>, string> = {
	sealed: 'Sellada',
	sending: 'Enviando…',
};

/** F18 · Entregas guardadas en el celular que esperan señal para enviarse. */
export function PendingScreen() {
	const pending = useFuncionarioStore((s) => s.pending);
	const online = useOnlineStatus();
	const [sending, setSending] = useState(false);

	async function retry() {
		setSending(true);
		await sendPendingQueue();
		setSending(false);
	}

	const count = pending.length;

	return (
		<ScreenFrame
			back={{ label: 'Jornada', fallback: 'F06' }}
			footer={
				count > 0 && (
					<Button block onClick={retry} disabled={!online || sending}>
						Reintentar envío
					</Button>
				)
			}
		>
			<h1 className="text-title">Pendientes por enviar</h1>
			{count === 0 ? (
				<InfoCard title="No hay entregas por enviar">Todas las entregas de hoy ya llegaron</InfoCard>
			) : (
				<>
					<InfoCard title={`${count} ${count === 1 ? 'entrega guardada' : 'entregas guardadas'} en el celular`}>
						{online ? 'Hay señal: puedes enviarlas ahora' : 'Se envían solas cuando vuelva la señal'}
					</InfoCard>
					<ul className="flex flex-col gap-2.5">
						{pending.map((delivery) => (
							<li key={delivery.receipt} className="flex flex-col gap-2 rounded-lg bg-surface px-4 py-3.5 shadow-soft">
								<div className="flex items-start justify-between gap-3">
									<span className="flex flex-col gap-0.5">
										<strong className="text-label font-semibold">
											{delivery.receipt} · {delivery.supportName}
										</strong>
										<span className="text-help text-text-muted">
											{delivery.maskedDocument} · {delivery.time}
										</span>
									</span>
									{delivery.state === 'alert' ? (
										<Badge variant="warn">Con alerta</Badge>
									) : (
										<span className="pt-1 text-help text-text">{stateLabel[delivery.state]}</span>
									)}
								</div>
								{delivery.state === 'alert' && (
									<p className="text-help text-text">
										Recibió un apoyo incompatible en otro punto mientras no había señal. Va a la veeduría y a la entidad; la
										confirmación se pide igual.
									</p>
								)}
							</li>
						))}
					</ul>
				</>
			)}
		</ScreenFrame>
	);
}
