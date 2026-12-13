import { useEffect, useState, type ReactNode } from 'react';

import { Badge } from '@/components/veridia/badge';
import { DataTable } from '@/components/veridia/data-table';
import { PageHeader } from '@/components/veridia/desktop-shell';
import { Stat } from '@/components/veridia/stat';
import { currentSearch, replaceWith } from '@/lib/navigation';
import { dayLabel, formatCount, timeLabel } from '../format';
import { getPayment, paymentResult, type ResultRow } from '../payments';
import { PAYMENTS_PATH, reviewPath } from './payments-screen';

const paymentBadge: Record<ResultRow['payment'], ReactNode> = {
	paid: <Badge variant="ok">Pagado</Badge>,
	'paid-alert': <Badge variant="warn">Pagado · con alerta</Badge>,
	failed: <Badge variant="stop">Fallido</Badge>,
};

function Reply({ text }: { text: string }) {
	if (text === 'Sí, completo') return <Badge variant="ok">{text}</Badge>;
	if (text === 'No me llegó') return <Badge variant="none">{text}</Badge>;
	return <>{text}</>;
}

/** A2b · Resultado del pago. */
export function PaymentResultScreen() {
	const [payment] = useState(() => getPayment(new URLSearchParams(currentSearch()).get('pago') ?? ''));

	useEffect(() => {
		if (payment?.status === 'review') replaceWith(reviewPath(payment.id));
	}, [payment]);

	if (!payment) {
		return <PageHeader title="No encontramos ese pago" back={{ label: 'Pagos', href: PAYMENTS_PATH }} />;
	}
	if (payment.status !== 'paid' || !payment.paidAt) return null;

	const result = paymentResult(payment);
	const day = dayLabel(payment.createdOn);

	return (
		<>
			<PageHeader
				back={{ label: 'Pagos', href: PAYMENTS_PATH }}
				title={`Resultado · ${payment.id}`}
				description={`Pagado ${day} ${timeLabel(payment.paidAt)}. Cada pago queda sellado con el comprobante del operador de la billetera.`}
			/>
			<div className="grid grid-cols-2 gap-3 lg:flex lg:gap-4">
				<Stat value={formatCount(result.paid)} label="Pagados" />
				<Stat value={formatCount(result.failed)} label="Fallidos (billetera inactiva)" />
				<Stat action value={`${result.confirmedPercent}%`} label="Confirmaron por WhatsApp" />
				<Stat value={formatCount(result.withAlert)} label="Con alerta" />
			</div>
			<DataTable<ResultRow>
				caption="Pagos por persona y respuesta del comerciante"
				rows={result.rows}
				getRowKey={(r) => r.code}
				columns={[
					{ header: 'Persona', rowHeader: true, cell: (r) => `${r.code} · ${r.maskedDocument}` },
					{ header: 'Billetera', cell: (r) => r.wallet },
					{ header: 'Pago', cell: (r) => paymentBadge[r.payment] },
					{ header: 'Respuesta del comerciante', cell: (r) => <Reply text={r.reply} /> },
				]}
			/>
			<p className="text-help text-text-muted">
				&quot;No me llegó&quot; con pago exitoso abre un caso para la veeduría con el comprobante del operador. Las
				denuncias de cobro no aparecen aquí.
			</p>
		</>
	);
}
