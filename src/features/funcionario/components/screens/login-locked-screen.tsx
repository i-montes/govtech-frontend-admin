import { Button } from '@/components/veridia/button';
import { StatusCard } from '@/components/veridia/status-card';
import { Timer } from '@/components/veridia/timer';
import { useCountdown } from '@/hooks/use-countdown';
import { useFuncionarioStore } from '../../store';
import { ScreenFrame } from '../screen-frame';

/**
 * F02c · Espera obligatoria. El backend no bloquea por códigos errados (el código
 * muere y se pide otro); bloquea 60 s si se piden o verifican más de 5 códigos
 * por minuto (`429 limite_sesion`).
 */
export function LoginLockedScreen() {
	const rateLimitedUntil = useFuncionarioStore((s) => s.rateLimitedUntil);
	const navigate = useFuncionarioStore((s) => s.navigate);
	const secondsLeft = useCountdown(rateLimitedUntil);

	return (
		<ScreenFrame
			footer={
				<Button block onClick={() => navigate('F01', { replace: true })} disabled={secondsLeft > 0}>
					Volver al inicio
				</Button>
			}
		>
			<StatusCard status="stop" kicker="ESPERA" title="Demasiados intentos">
				Por seguridad espera un momento antes de pedir otro código.
			</StatusCard>
			<Timer label="Podrás intentar de nuevo en" seconds={secondsLeft} />
			<p className="text-help text-text-muted">
				Si no fuiste tú, avísale al admin de tu entidad: puede desactivar tu acceso.
			</p>
		</ScreenFrame>
	);
}
