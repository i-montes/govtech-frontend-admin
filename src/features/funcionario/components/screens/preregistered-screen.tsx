import { Check } from 'lucide-react';

import { Button } from '@/components/veridia/button';
import { getWorkday } from '../../data';
import { useFuncionarioStore } from '../../store';
import { InfoCard } from '../info-card';
import { ScreenFrame } from '../screen-frame';

/** F13 · Prerregistro listo. */
export function PreregisteredScreen() {
	const navigate = useFuncionarioStore((s) => s.navigate);
	const { point } = getWorkday();

	return (
		<ScreenFrame
			footer={
				<>
					<Button variant="primary" block onClick={() => navigate('F07', { replace: true })}>
						Siguiente persona
					</Button>
					<Button block onClick={() => navigate('F06', { replace: true })}>
						Volver a la jornada
					</Button>
				</>
			}
		>
			<div className="flex flex-col items-center gap-3 pt-4 text-center">
				<span className="inline-flex size-20 items-center justify-center rounded-pill bg-ok-bg text-ok">
					<Check aria-hidden className="size-9" />
				</span>
				<h1 className="text-title">Quedó prerregistrado</h1>
				<p className="text-help text-text-muted">Hoy no se entrega. Temis lo cruza con el RUD y los censos.</p>
			</div>
			<InfoCard title={`Lista de prioridad de ${point.city}`}>
				Le llegará un SMS al validarse, con el punto y la fecha
			</InfoCard>
		</ScreenFrame>
	);
}
