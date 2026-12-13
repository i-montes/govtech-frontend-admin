import { Button } from '@/components/veridia/button';
import { StatusCard } from '@/components/veridia/status-card';
import { getWorkday } from '../../data';
import { useFuncionarioStore } from '../../store';
import { useLookup } from '../../use-lookup';
import { DeliverySummary, PersonSummary } from '../person-summary';
import { ScreenFrame } from '../screen-frame';

/** F08 · Semáforo verde. */
export function GreenScreen() {
	const navigate = useFuncionarioStore((s) => s.navigate);
	const current = useLookup();
	const { support, quantityPerPerson } = getWorkday();
	if (!current?.entry) return null;

	return (
		<ScreenFrame
			back={{ label: 'Nueva búsqueda', fallback: 'F07' }}
			footer={
				<>
					<Button variant="primary" block onClick={() => navigate('F14')}>
						Continuar
					</Button>
					<Button block onClick={() => navigate('F06', { replace: true })}>
						Cancelar
					</Button>
				</>
			}
		>
			<StatusCard status="ok" title="No tiene apoyos incompatibles">
				Puedes entregar con prueba de presencia.
			</StatusCard>
			<DeliverySummary support={support} quantity={quantityPerPerson} />
			<PersonSummary entry={current.entry} documentType={current.lookup.documentType} />
		</ScreenFrame>
	);
}
