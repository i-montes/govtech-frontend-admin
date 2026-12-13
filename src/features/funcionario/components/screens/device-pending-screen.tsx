import { Button } from '@/components/veridia/button';
import { StatusCard } from '@/components/veridia/status-card';
import { useFuncionarioStore } from '../../store';
import { useRequestCode } from '../../use-request-code';
import { InfoCard } from '../info-card';
import { ScreenFrame } from '../screen-frame';

/**
 * F03 · Celular pendiente de aprobación. No está en el diseño: la API responde
 * `202 pendiente_aprobacion` cuando el código es correcto pero el celular es nuevo.
 * Cuando el equipo lo aprueba, se pide otro código.
 */
export function DevicePendingScreen() {
	const login = useFuncionarioStore((s) => s.login);
	const navigate = useFuncionarioStore((s) => s.navigate);
	const requestCode = useRequestCode();

	async function retry() {
		if (login) await requestCode(login, { replace: true });
		else navigate('F01', { replace: true });
	}

	return (
		<ScreenFrame
			footer={
				<>
					<Button variant="primary" block onClick={retry}>
						Pedir otro código
					</Button>
					<Button block onClick={() => navigate('F01', { replace: true })}>
						Volver al inicio
					</Button>
				</>
			}
		>
			<StatusCard status="warn" kicker="EN ESPERA" title="Este celular espera aprobación">
				Es la primera vez que entras desde este celular. El admin de tu entidad debe aprobarlo.
			</StatusCard>
			<InfoCard title="Cuando lo aprueben, pide otro código">El código anterior ya no sirve</InfoCard>
			<p className="text-help text-text-muted">Si cambiaste de celular, el anterior deja de funcionar al aprobar este.</p>
		</ScreenFrame>
	);
}
