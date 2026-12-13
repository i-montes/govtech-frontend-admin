import { useEffect } from 'react';
import { Check } from 'lucide-react';

import { Button } from '@/components/veridia/button';
import { getWorkday } from '../../data';
import { useFuncionarioStore } from '../../store';
import { InfoCard } from '../info-card';
import { ScreenFrame } from '../screen-frame';

/** F17 · Comprobante de la entrega registrada. */
export function ReceiptScreen() {
	const receipt = useFuncionarioStore((s) => s.lastReceipt);
	const navigate = useFuncionarioStore((s) => s.navigate);
	const { support } = getWorkday();

	useEffect(() => {
		if (!receipt) navigate('F06', { replace: true });
	}, [receipt, navigate]);

	if (!receipt) return null;

	return (
		<ScreenFrame
			footer={
				<>
					<Button variant="primary" block onClick={() => navigate('F07', { replace: true })}>
						Siguiente persona
					</Button>
					<Button block onClick={() => navigate('F06', { replace: true })}>
						Volver a la jornada
					</Button>
				</>
			}
		>
			<div className="flex flex-col items-center gap-3 pt-4 text-center">
				<span className="inline-flex size-20 items-center justify-center rounded-pill bg-ok-bg text-ok">
					<Check aria-hidden className="size-9" />
				</span>
				<h1 className="text-title">Entrega registrada</h1>
				<p className="text-help text-text-muted">
					{support.name} · {support.provider} · Hoy {receipt.time}
				</p>
			</div>
			<InfoCard title={`Comprobante ${receipt.code}`}>Enviado por SMS al celular {receipt.maskedPhone}</InfoCard>
			<InfoCard title="Le pediremos confirmar">Sí · No · Recibí menos · Me pidieron algo</InfoCard>
		</ScreenFrame>
	);
}
