import { Button } from '@/components/veridia/button';
import { StatusCard } from '@/components/veridia/status-card';
import { Timer } from '@/components/veridia/timer';
import { useCountdown } from '@/hooks/use-countdown';
import { useFuncionarioStore } from '../../store';
import { ScreenFrame } from '../screen-frame';

/** F02c · Bloqueo temporal tras 3 intentos. */
export function LoginLockedScreen() {
	const lockedUntil = useFuncionarioStore((s) => s.loginLockedUntil);
	const navigate = useFuncionarioStore((s) => s.navigate);
	const secondsLeft = useCountdown(lockedUntil);

	return (
		<ScreenFrame
			footer={
				<Button block onClick={() => navigate('F01', { replace: true })}>
					Volver al inicio
				</Button>
			}
		>
			<StatusCard status="stop" kicker="BLOQUEADO" title="Fallaste 3 veces">
				Por seguridad tu usuario quedó bloqueado por un tiempo.
			</StatusCard>
			<Timer label="Podrás intentar de nuevo en" seconds={secondsLeft} />
			<p className="text-help text-text-muted">
				Si no fuiste tú, avísale al admin de tu entidad: puede desactivar tu acceso.
			</p>
		</ScreenFrame>
	);
}
