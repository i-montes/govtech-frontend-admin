import { useState } from 'react';

import { Button } from '@/components/veridia/button';
import { CodeInput } from '@/components/veridia/code-input';
import { StatusCard } from '@/components/veridia/status-card';
import { Timer } from '@/components/veridia/timer';
import { useCountdown } from '@/hooks/use-countdown';
import { maskPhone } from '@/lib/mask';
import { MAX_ATTEMPTS, officerAuth } from '../../auth';
import { getWorkday } from '../../data';
import { useFuncionarioStore } from '../../store';
import { InfoCard } from '../info-card';
import { ScreenFrame } from '../screen-frame';

/** F02 · Código al celular registrado. Con intentos fallidos se ve como F02b. */
export function LoginCodeScreen() {
	const login = useFuncionarioStore((s) => s.login);
	const attempts = useFuncionarioStore((s) => s.loginAttempts);
	const codeExpiresAt = useFuncionarioStore((s) => s.codeExpiresAt);
	const pin = useFuncionarioStore((s) => s.pin);
	const sessionStarted = useFuncionarioStore((s) => s.sessionStarted);
	const failLoginCode = useFuncionarioStore((s) => s.failLoginCode);
	const completeLogin = useFuncionarioStore((s) => s.completeLogin);
	const navigate = useFuncionarioStore((s) => s.navigate);

	const [code, setCode] = useState('');
	const [verifying, setVerifying] = useState(false);
	const secondsLeft = useCountdown(codeExpiresAt);
	const hasError = attempts > 0;

	async function verify() {
		if (!login || code.length < 4) return;
		setVerifying(true);
		// Un código vencido cuenta como intento fallido, igual que uno equivocado.
		const result = secondsLeft === 0 ? 'invalid' : await officerAuth.verifyCode(login, code);
		setVerifying(false);
		setCode('');
		if (result === 'ok') {
			completeLogin();
			// Sin PIN (primer ingreso u olvido) se crea uno; si la jornada ya estaba abierta, se vuelve a ella.
			navigate(pin && sessionStarted ? 'F06' : 'F04', { replace: true });
			return;
		}
		const outcome = failLoginCode();
		navigate(outcome === 'locked' ? 'F02c' : 'F02b', { replace: true });
	}

	const footer = (
		<>
			<Button variant="primary" block onClick={verify} disabled={code.length < 4 || verifying}>
				Verificar
			</Button>
			{hasError && (
				<Button block onClick={() => navigate('F01', { replace: true })}>
					Revisar mis datos
				</Button>
			)}
		</>
	);

	return (
		<ScreenFrame back={{ label: 'Volver', fallback: 'F01' }} footer={footer}>
			{hasError ? (
				<StatusCard status="stop" kicker="ERROR" title="Datos incorrectos">
					Revisa el documento, la fecha y el código.
				</StatusCard>
			) : (
				<>
					<h1 className="text-title">Ingresa el código</h1>
					<InfoCard title={`Lo enviamos al celular ${maskPhone(getWorkday().officer.phone)}`}>Por WhatsApp o SMS</InfoCard>
				</>
			)}

			<CodeInput label="Código de 4 dígitos" value={code} onChange={setCode} autoFocus />

			<Timer
				label="El código vence en"
				seconds={secondsLeft}
				help={hasError ? undefined : `Intento ${attempts + 1} de ${MAX_ATTEMPTS}`}
			/>
			{hasError && (
				<p className="text-help text-text-muted">
					Intento {attempts + 1} de {MAX_ATTEMPTS}. Por seguridad no decimos cuál dato falló. Al tercer intento la
					cuenta se bloquea por un tiempo.
				</p>
			)}
		</ScreenFrame>
	);
}
