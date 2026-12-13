import { Button } from '@/components/veridia/button';
import { StatusCard } from '@/components/veridia/status-card';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { maskPhone } from '@/lib/mask';
import { getWorkday } from '../../data';
import { useFuncionarioStore } from '../../store';
import { useRequestCode } from '../../use-request-code';
import { InfoCard } from '../info-card';
import { ScreenFrame } from '../screen-frame';

/** F04c · PIN fallido 3 veces. */
export function PinLockedScreen() {
	const login = useFuncionarioStore((s) => s.login);
	const requestCode = useRequestCode();
	const navigate = useFuncionarioStore((s) => s.navigate);
	const online = useOnlineStatus();

	async function sendCode() {
		if (login) await requestCode(login, { replace: true });
		else navigate('F01', { replace: true });
	}

	return (
		<ScreenFrame
			footer={
				<Button variant="primary" block onClick={sendCode} disabled={!online}>
					Enviar código
				</Button>
			}
		>
			<StatusCard status="stop" kicker="BLOQUEADA" title="Fallaste el PIN 3 veces">
				Para seguir necesitas un código en tu celular registrado.
			</StatusCard>
			<InfoCard title="Tus entregas guardadas no se borran">Se envían cuando vuelvas a entrar</InfoCard>
			<p className="text-help text-text-muted">
				Te enviamos el código al {maskPhone(getWorkday().officer.phone)}. Necesitas señal. Después creas un PIN nuevo.
			</p>
		</ScreenFrame>
	);
}
