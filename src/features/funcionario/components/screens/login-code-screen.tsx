import { useState } from 'react';

import { Button } from '@/components/veridia/button';
import { Callout } from '@/components/veridia/callout';
import { CodeInput } from '@/components/veridia/code-input';
import { StatusCard } from '@/components/veridia/status-card';
import { Timer } from '@/components/veridia/timer';
import { useCountdown } from '@/hooks/use-countdown';
import { getDeviceId, officerAuth, setSession } from '../../auth';
import { useFuncionarioStore } from '../../store';
import { InfoCard } from '../info-card';
import { ScreenFrame } from '../screen-frame';

const channelLabel = { whatsapp: 'Por WhatsApp', sms: 'Por SMS' } as const;

/** F02 · Código al celular registrado. Con intentos fallidos se ve como F02b. */
export function LoginCodeScreen() {
	const request = useFuncionarioStore((s) => s.codeRequest);
	const attemptsLeft = useFuncionarioStore((s) => s.attemptsLeft);
	const pin = useFuncionarioStore((s) => s.pin);
	const sessionStarted = useFuncionarioStore((s) => s.sessionStarted);
	const codeRejected = useFuncionarioStore((s) => s.codeRejected);
	const rateLimit = useFuncionarioStore((s) => s.rateLimit);
	const signedIn = useFuncionarioStore((s) => s.signedIn);
	const navigate = useFuncionarioStore((s) => s.navigate);

	const [code, setCode] = useState('');
	const [verifying, setVerifying] = useState(false);
	const [failed, setFailed] = useState(false);
	const secondsLeft = useCountdown(request?.expiresAt ?? 0);

	const maxAttempts = request?.maxAttempts ?? 3;
	const attempt = maxAttempts - attemptsLeft + 1;
	const hasError = attempt > 1;

	async function verify() {
		if (!request || code.length < 4) return;
		setVerifying(true);
		setFailed(false);
		let result: Awaited<ReturnType<typeof officerAuth.verifyCode>>;
		try {
			result = await officerAuth.verifyCode({ requestId: request.requestId, code, deviceId: getDeviceId() });
		} catch {
			// Sin conexión: el código sigue vivo, se puede reintentar sin gastar un intento.
			setVerifying(false);
			setFailed(true);
			return;
		}
		setVerifying(false);
		setCode('');

		switch (result.status) {
			case 'ok':
				setSession(result.session);
				signedIn();
				// Sin PIN (primer ingreso u olvido) se crea uno; si la jornada ya estaba abierta, se vuelve a ella.
				navigate(pin && sessionStarted ? 'F06' : 'F04', { replace: true });
				return;
			case 'pending-approval':
				navigate('F03', { replace: true });
				return;
			case 'rate-limited':
				rateLimit(result.retryAfterSeconds);
				navigate('F02c', { replace: true });
				return;
			case 'invalid':
				// Con 0 intentos el código muere: se vuelve a F01 a pedir otro.
				navigate(codeRejected(result.attemptsLeft) === 'dead' ? 'F01' : 'F02b', { replace: true });
		}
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
					{request && (
						<InfoCard title={`Lo enviamos al celular ${request.maskedPhone}`}>{channelLabel[request.channel]}</InfoCard>
					)}
				</>
			)}

			{failed && (
				<Callout variant="info">No pudimos verificar el código. Revisa la señal e intenta de nuevo.</Callout>
			)}

			<CodeInput label="Código de 4 dígitos" value={code} onChange={setCode} autoFocus />

			<Timer
				label="El código vence en"
				seconds={secondsLeft}
				help={hasError ? undefined : `Intento ${attempt} de ${maxAttempts}`}
			/>
			{hasError && (
				<p className="text-help text-text-muted">
					Intento {attempt} de {maxAttempts}. Por seguridad no decimos cuál dato falló. Si fallas el tercero, el código
					deja de servir y pides uno nuevo.
				</p>
			)}
		</ScreenFrame>
	);
}
