import { Button } from '@/components/veridia/button';
import { StatusCard } from '@/components/veridia/status-card';
import { Timer } from '@/components/veridia/timer';
import { useCountdown } from '@/hooks/use-countdown';
import { documentTypes } from '../../schemas';
import { useFuncionarioStore } from '../../store';
import { useLookup } from '../../use-lookup';
import { InfoCard } from '../info-card';
import { ScreenFrame } from '../screen-frame';

/** F14b · Comerciante bloqueado por 2 horas tras 3 códigos fallidos. */
export function MerchantLockedScreen() {
	const locks = useFuncionarioStore((s) => s.merchantLocks);
	const navigate = useFuncionarioStore((s) => s.navigate);
	const current = useLookup();
	const entryKey = current?.entry?.key;
	const secondsLeft = useCountdown(entryKey ? (locks[entryKey] ?? 0) : 0);

	if (!current?.entry) return null;
	const { entry, lookup } = current;
	const documentLabel = documentTypes.find((t) => t.value === lookup.documentType)?.label ?? lookup.documentType;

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
			<StatusCard status="stop" kicker="BLOQUEADO" title="Comerciante bloqueado por 2 horas">
				El código falló 3 veces. Por ahora no se puede registrar esta entrega.
			</StatusCard>
			<InfoCard title={`${documentLabel} ${entry.maskedDocument} · ${entry.maskedName}`}>
				Se generó una alerta para el admin
			</InfoCard>
			<Timer label="Podrá intentar de nuevo en" seconds={secondsLeft} />
			<p className="text-help text-text-muted">
				Si el comerciante cambió de celular, debe actualizarlo por el WhatsApp de Verídia antes de volver al punto.
			</p>
		</ScreenFrame>
	);
}
