import { useEffect, useState } from 'react';

import { Button } from '@/components/veridia/button';
import { CheckRow } from '@/components/veridia/check-row';
import { CodeInput } from '@/components/veridia/code-input';
import { MAX_ATTEMPTS } from '../../auth';
import { verifyMerchantCode } from '../../data';
import { documentTypes } from '../../schemas';
import { useFuncionarioStore } from '../../store';
import { useLookup } from '../../use-lookup';
import { InfoCard } from '../info-card';
import { ScreenFrame } from '../screen-frame';

/** F14 · Verificar identidad: documento físico + código que dicta el comerciante. */
export function VerifyScreen() {
	const attempts = useFuncionarioStore((s) => s.merchantAttempts);
	const locks = useFuncionarioStore((s) => s.merchantLocks);
	const failMerchantCode = useFuncionarioStore((s) => s.failMerchantCode);
	const merchantVerified = useFuncionarioStore((s) => s.merchantVerified);
	const navigate = useFuncionarioStore((s) => s.navigate);
	const current = useLookup();

	const [documentChecked, setDocumentChecked] = useState(false);
	const [code, setCode] = useState('');
	const [verifying, setVerifying] = useState(false);

	const entryKey = current?.entry?.key;
	const locked = entryKey !== undefined && (locks[entryKey] ?? 0) > Date.now();

	// Un comerciante bloqueado no puede volver a intentarlo hasta que pase el bloqueo.
	useEffect(() => {
		if (locked) navigate('F14b', { replace: true });
	}, [locked, navigate]);

	if (!current?.entry || !entryKey || locked) return null;
	const { entry, lookup } = current;
	const documentLabel = documentTypes.find((t) => t.value === lookup.documentType)?.label ?? lookup.documentType;

	async function verify() {
		if (!entryKey || !documentChecked || code.length < 4) return;
		setVerifying(true);
		const result = await verifyMerchantCode(entryKey, code);
		setVerifying(false);
		setCode('');
		if (result === 'ok') {
			merchantVerified(entryKey);
			navigate('F16', { replace: true });
			return;
		}
		if (failMerchantCode(entryKey) === 'locked') navigate('F14b', { replace: true });
	}

	const hasError = attempts > 0;

	return (
		<ScreenFrame
			back={{ label: 'Volver', fallback: 'F07' }}
			footer={
				<>
					<Button variant="primary" block onClick={verify} disabled={!documentChecked || code.length < 4 || verifying}>
						Verificar
					</Button>
					<Button block onClick={() => navigate('F15')}>
						Sin señal · Entrega sin conexión
					</Button>
				</>
			}
		>
			<h1 className="text-title">Verificar identidad</h1>
			<InfoCard title={`${documentLabel} ${entry.maskedDocument} · ${entry.maskedName}`}>
				Celular de la lista {entry.maskedPhone}
			</InfoCard>
			<CheckRow checked={documentChecked} onCheckedChange={setDocumentChecked}>
				Revisé el documento físico y coincide
			</CheckRow>
			<div className="flex flex-col gap-2">
				<span className="text-label">Código que dicta el comerciante</span>
				<CodeInput
					id="merchant-code"
					label="Código que dicta el comerciante"
					value={code}
					onChange={setCode}
					error={hasError}
					help={
						hasError
							? `Código incorrecto. Intento ${attempts + 1} de ${MAX_ATTEMPTS}: si falla, el comerciante queda bloqueado por 2 horas.`
							: `Tienes ${MAX_ATTEMPTS} intentos. Si fallan los ${MAX_ATTEMPTS}, el comerciante queda bloqueado por 2 horas.`
					}
				/>
			</div>
		</ScreenFrame>
	);
}
