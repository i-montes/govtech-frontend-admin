import { useEffect, useState } from 'react';

import { Button } from '@/components/veridia/button';
import { getWorkday, recordDelivery } from '../../data';
import { useFuncionarioStore } from '../../store';
import { useLookup } from '../../use-lookup';
import { ScreenFrame } from '../screen-frame';

/** F16 · Registrar entrega. Solo se llega con el código del comerciante verificado. */
export function RegisterScreen() {
	const verifiedKey = useFuncionarioStore((s) => s.verifiedKey);
	const registerDelivery = useFuncionarioStore((s) => s.registerDelivery);
	const navigate = useFuncionarioStore((s) => s.navigate);
	const current = useLookup();
	const { support, quantityPerPerson } = getWorkday();
	const [saving, setSaving] = useState(false);

	const entry = current?.entry;
	const verified = entry !== undefined && entry.key === verifiedKey;

	useEffect(() => {
		if (current && !verified) navigate('F14', { replace: true });
	}, [current, verified, navigate]);

	if (!entry || !verified || !current) return null;

	function register() {
		if (!entry) return;
		setSaving(true);
		recordDelivery(entry.key);
		registerDelivery({
			supportName: support.name,
			maskedDocument: entry.maskedDocument,
			maskedPhone: entry.maskedPhone,
			yellow: current?.result.status === 'warn',
			offline: false,
		});
		navigate('F17', { replace: true });
	}

	const rows = [
		['Apoyo', `${support.name} · ${quantityPerPerson}`],
		['Entidad', support.provider],
		['Comerciante', `${entry.maskedDocument} · ${entry.maskedName}`],
		['Celular', entry.maskedPhone],
		['Presencia', 'Código verificado'],
	] as const;

	return (
		<ScreenFrame
			back={{ label: 'Volver', fallback: 'F14' }}
			footer={
				<Button variant="primary" block onClick={register} disabled={saving}>
					Registrar entrega
				</Button>
			}
		>
			<h1 className="text-title">Registrar entrega</h1>
			<dl className="flex flex-col gap-4 px-1 text-label">
				{rows.map(([term, value]) => (
					<div key={term} className="flex justify-between gap-3">
						<dt className="font-normal text-text-muted">{term}</dt>
						<dd className="text-right font-semibold">{value}</dd>
					</div>
				))}
			</dl>
			<p className="text-help text-text-muted">
				Apoyo y cantidad los fija el admin. Al registrar, la entrega queda sellada con hora, ubicación y firma.
			</p>
		</ScreenFrame>
	);
}
