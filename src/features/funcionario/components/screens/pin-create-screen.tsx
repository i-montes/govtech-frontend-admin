import { useState } from 'react';

import { Button } from '@/components/veridia/button';
import { CodeInput } from '@/components/veridia/code-input';
import { useFuncionarioStore } from '../../store';
import { ScreenFrame } from '../screen-frame';

/** F04 · Crear PIN local. */
export function PinCreateScreen() {
	const sessionStarted = useFuncionarioStore((s) => s.sessionStarted);
	const setPin = useFuncionarioStore((s) => s.setPin);
	const navigate = useFuncionarioStore((s) => s.navigate);

	const [pin, setPinValue] = useState('');
	const [confirmation, setConfirmation] = useState('');
	const complete = pin.length === 4 && confirmation.length === 4;
	const mismatch = complete && pin !== confirmation;

	function save() {
		if (!complete || mismatch) return;
		setPin(pin);
		// Tras recuperar el PIN (F04c) la jornada sigue; en el primer ingreso falta prepararla (F05).
		navigate(sessionStarted ? 'F06' : 'F05', { replace: true });
	}

	return (
		<ScreenFrame
			footer={
				<Button variant="primary" block onClick={save} disabled={!complete || mismatch}>
					Guardar PIN
				</Button>
			}
		>
			<h1 className="text-title">Crea tu PIN</h1>
			<p className="text-help text-text-muted">
				Con este PIN abres la app aunque no haya señal. La sesión dura solo tu jornada.
			</p>
			<div className="flex flex-col gap-2">
				<span className="text-label">PIN de 4 dígitos</span>
				<CodeInput label="PIN de 4 dígitos" value={pin} onChange={setPinValue} masked autoFocus />
			</div>
			<div className="flex flex-col gap-2">
				<span className="text-label">Confírmalo</span>
				<CodeInput
					label="Confirma el PIN"
					value={confirmation}
					onChange={setConfirmation}
					masked
					error={mismatch}
					help={mismatch ? 'Los PIN no coinciden' : undefined}
				/>
			</div>
		</ScreenFrame>
	);
}
