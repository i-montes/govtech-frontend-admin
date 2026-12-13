import { Button } from '@/components/veridia/button';
import { StatusCard } from '@/components/veridia/status-card';
import { getWorkday } from '../../data';
import { useFuncionarioStore } from '../../store';
import { useLookup } from '../../use-lookup';
import { DeliverySummary, PersonSummary } from '../person-summary';
import { ScreenFrame } from '../screen-frame';

/** F10 · Semáforo rojo: no se entrega y no hay forma de saltarlo. */
export function RedScreen() {
	const navigate = useFuncionarioStore((s) => s.navigate);
	const current = useLookup();
	const { support, quantityPerPerson } = getWorkday();
	if (!current?.entry) return null;

	return (
		<ScreenFrame
			back={{ label: 'Nueva búsqueda', fallback: 'F07' }}
			footer={
				<>
					<Button variant="primary" block onClick={() => navigate('F06', { replace: true })}>
						No entregar
					</Button>
					<Button block onClick={() => navigate('F11')}>
						Reportar un error
					</Button>
				</>
			}
		>
			<StatusCard status="stop" title="Ya tiene un apoyo incompatible">
				No se entrega. No hay forma de saltar el rojo.
			</StatusCard>
			<DeliverySummary support={support} quantity={quantityPerPerson} blocked />
			<PersonSummary entry={current.entry} documentType={current.lookup.documentType} />
			<p className="text-help text-text-muted">Le enviamos un SMS al comerciante con el motivo y cómo apelar.</p>
		</ScreenFrame>
	);
}
