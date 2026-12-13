import { useState } from 'react';

import { Button } from '@/components/veridia/button';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { officerAuth } from '../../auth';
import { clearWorkday, getWorkday } from '../../data';
import { useFuncionarioStore } from '../../store';
import { sendPendingQueue } from '../../use-send-pending';
import { InfoCard } from '../info-card';
import { ScreenFrame } from '../screen-frame';

function twoDigits(value: number): string {
	return String(value).padStart(2, '0');
}

/** F19 · Terminar jornada: envía lo pendiente, cierra la sesión y borra la lista del celular. */
export function EndWorkdayScreen() {
	const deliveriesToday = useFuncionarioStore((s) => s.deliveriesToday);
	const yellowUsed = useFuncionarioStore((s) => s.yellowUsed);
	const pendingCount = useFuncionarioStore((s) => s.pending.length);
	const endWorkday = useFuncionarioStore((s) => s.endWorkday);
	const navigate = useFuncionarioStore((s) => s.navigate);
	const online = useOnlineStatus();
	const { point, support, endsAt } = getWorkday();
	const [finishing, setFinishing] = useState(false);

	async function finish() {
		setFinishing(true);
		if (pendingCount > 0) {
			await sendPendingQueue();
			// Si algo no salió, la jornada queda abierta hasta que se envíe.
			if (useFuncionarioStore.getState().pending.length > 0) {
				setFinishing(false);
				return;
			}
		}
		// Sin conexión al cerrar, la sesión vence sola a las 23:59; la jornada local se cierra igual.
		await officerAuth.closeSession().catch(() => undefined);
		endWorkday();
		clearWorkday();
	}

	const blockedOffline = pendingCount > 0 && !online;

	return (
		<ScreenFrame
			back={{ label: 'Jornada', fallback: 'F06' }}
			footer={
				<>
					<Button variant="primary" block onClick={finish} disabled={finishing || blockedOffline}>
						{pendingCount > 0 ? 'Enviar y terminar' : 'Terminar jornada'}
					</Button>
					<Button block onClick={() => navigate('F06', { replace: true })}>
						Volver a la jornada
					</Button>
				</>
			}
		>
			<h1 className="text-title">Terminar jornada</h1>
			<InfoCard title={`Hoy: ${twoDigits(deliveriesToday)} entregas · ${yellowUsed} amarillos`}>
				{point.name} · {support.name}
			</InfoCard>
			{pendingCount > 0 && (
				<section className="flex flex-col gap-1.5 rounded-lg border-2 border-brand-ink bg-surface px-5 py-4">
					<h2 className="text-heading">
						Tienes {pendingCount} {pendingCount === 1 ? 'entrega' : 'entregas'} por enviar
					</h2>
					<p className="text-help text-text">
						{blockedOffline
							? 'No hay señal: la jornada queda abierta y se envían solas cuando la haya.'
							: 'Hay que enviarlas antes de terminar. Si no hay señal, la jornada queda abierta y se envían solas cuando la haya.'}
					</p>
				</section>
			)}
			<p className="text-help text-text-muted">
				Al terminar se borra del celular la lista cifrada del punto. Mañana entras otra vez con documento y código. Si no
				terminas, la jornada se cierra sola a las {endsAt.endsWith(".") ? endsAt : `${endsAt}.`}
			</p>
		</ScreenFrame>
	);
}
