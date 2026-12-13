import { useState } from 'react';

import { Button } from '@/components/veridia/button';
import { CodeInput } from '@/components/veridia/code-input';
import { MAX_ATTEMPTS } from '../../auth';
import { getWorkday } from '../../data';
import { useFuncionarioStore } from '../../store';
import { useRequestCode } from '../../use-request-code';
import { InfoCard } from '../info-card';
import { ScreenFrame } from '../screen-frame';

/** F04b · App bloqueada: ingresa tu PIN. */
export function PinUnlockScreen() {
	const storedPin = useFuncionarioStore((s) => s.pin);
	const attempts = useFuncionarioStore((s) => s.pinAttempts);
	const login = useFuncionarioStore((s) => s.login);
	const failPin = useFuncionarioStore((s) => s.failPin);
	const unlock = useFuncionarioStore((s) => s.unlock);
	const requestCode = useRequestCode();
	const navigate = useFuncionarioStore((s) => s.navigate);
	const { officer, point, endsAt } = getWorkday();

	const [pin, setPin] = useState('');

	function submit() {
		if (pin.length < 4) return;
		if (pin === storedPin) {
			unlock();
			return;
		}
		setPin('');
		if (failPin() === 'locked') navigate('F04c', { replace: true });
	}

	async function forgotPin() {
		// Recuperar el PIN exige un código nuevo al celular registrado (F02 → F04).
		if (login) await requestCode(login, { replace: true });
		else navigate('F01', { replace: true });
	}

	return (
		<ScreenFrame
			footer={
				<>
					<Button variant="primary" block onClick={submit} disabled={pin.length < 4}>
						Desbloquear
					</Button>
					<Button block onClick={forgotPin}>
						Olvidé mi PIN
					</Button>
				</>
			}
		>
			<h1 className="text-title">Ingresa tu PIN</h1>
			<InfoCard title={`${officer.fullName} · ${point.name}`}>Jornada activa hasta las {endsAt}</InfoCard>
			<p className="text-help text-text-muted">
				La app se bloquea sola a los 3 minutos sin uso o si sales de ella. Tu jornada sigue abierta y funciona sin
				señal.
			</p>
			<CodeInput
				label="PIN de 4 dígitos"
				value={pin}
				onChange={setPin}
				masked
				autoFocus
				error={attempts > 0}
				help={attempts > 0 ? `Intento ${attempts + 1} de ${MAX_ATTEMPTS}` : `Tienes ${MAX_ATTEMPTS} intentos.`}
			/>
		</ScreenFrame>
	);
}
