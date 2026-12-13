import { useId, useState } from 'react';
import { Check, Plus } from 'lucide-react';

import { Button } from '@/components/veridia/button';
import { getWorkday, recordDelivery } from '../../data';
import { useFuncionarioStore } from '../../store';
import { useLookup } from '../../use-lookup';
import { InfoCard } from '../info-card';
import { ScreenFrame } from '../screen-frame';
import { SignaturePad } from '../signature-pad';

/** F15 · Entrega sin señal: foto con el apoyo y firma del comerciante, sellada en el celular. */
export function OfflineDeliveryScreen() {
	const pendingCount = useFuncionarioStore((s) => s.pending.length);
	const registerDelivery = useFuncionarioStore((s) => s.registerDelivery);
	const showNotice = useFuncionarioStore((s) => s.showNotice);
	const navigate = useFuncionarioStore((s) => s.navigate);
	const current = useLookup();
	const { support, offlineCap } = getWorkday();
	const photoId = useId();

	const [photo, setPhoto] = useState<File | null>(null);
	const [signed, setSigned] = useState(false);

	if (!current?.entry) return null;
	const { entry, result } = current;
	const left = Math.max(0, offlineCap - pendingCount);
	const capReached = left === 0;

	function save() {
		if (!photo || !signed || capReached) return;
		recordDelivery(entry.key);
		registerDelivery({
			supportName: support.name,
			maskedDocument: entry.maskedDocument,
			maskedPhone: entry.maskedPhone,
			yellow: result.status === 'warn',
			offline: true,
		});
		showNotice('Entrega guardada en el celular. Se envía sola cuando vuelva la señal.');
		navigate('F06', { replace: true });
	}

	return (
		<ScreenFrame
			back={{ label: 'Volver', fallback: 'F14' }}
			footer={
				<Button variant="primary" block onClick={save} disabled={!photo || !signed || capReached}>
					Guardar entrega
				</Button>
			}
		>
			<h1 className="text-title">Entrega sin señal</h1>
			<InfoCard title={`Te quedan ${left} de ${offlineCap} entregas sin señal`}>
				{capReached ? 'Llegaste al tope: espera a tener señal para seguir' : 'Al llegar al tope, hay que esperar señal'}
			</InfoCard>

			<div className="flex flex-col gap-2">
				<span className="text-label">Foto con el apoyo</span>
				<label
					htmlFor={photoId}
					className="flex h-24 cursor-pointer items-center justify-center gap-2 rounded-md border-[1.5px] border-dashed border-border-strong bg-surface text-label font-normal text-text-muted has-focus-visible:ring-2 has-focus-visible:ring-brand-blue"
				>
					{photo ? (
						<>
							<Check aria-hidden className="size-5 text-ok" />
							<span className="text-text">Foto lista · Cambiar</span>
						</>
					) : (
						<>
							<Plus aria-hidden className="size-5" />
							Tomar foto
						</>
					)}
					<input
						id={photoId}
						type="file"
						accept="image/*"
						capture="environment"
						aria-label="Foto con el apoyo"
						className="sr-only"
						onChange={(event) => setPhoto(event.target.files?.[0] ?? null)}
					/>
				</label>
			</div>

			<SignaturePad label="Firma del comerciante" signed={signed} onSignedChange={setSigned} />
			<p className="text-help text-text-muted">Queda sellada en el celular y se revisa al sincronizar.</p>
		</ScreenFrame>
	);
}
