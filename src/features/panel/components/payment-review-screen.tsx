import { useEffect, useState } from 'react';

import { Badge } from '@/components/veridia/badge';
import { Button } from '@/components/veridia/button';
import { DataTable } from '@/components/veridia/data-table';
import { PageHeader } from '@/components/veridia/desktop-shell';
import { Segmented } from '@/components/veridia/segmented';
import { Stat } from '@/components/veridia/stat';
import { currentSearch, navigateTo, replaceWith } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { COMPATIBILITY_VERSION, greenSample } from '@/mocks/panel-payments';
import {
	confirmPayment,
	decide,
	getPayment,
	getReviewRows,
	pendingDecisions,
	reviewCounts,
	type Decision,
	type Payment,
} from '../payments';
import { formatCount, formatMoney } from '../format';
import { PAYMENTS_PATH, resultPath } from './payments-screen';

type Tab = 'yellow' | 'red' | 'wallet' | 'green';

interface Row {
	code: string;
	maskedDocument: string;
	reason: string;
	wallet: string;
	group: Tab;
}

const greenRows: Row[] = greenSample.map((g) => ({
	...g,
	reason: 'No tiene ningún apoyo incompatible',
	group: 'green',
}));

function DecisionButtons({ row, decision, onDecide }: { row: Row; decision?: Decision; onDecide: (d: Decision) => void }) {
	const option = (value: Decision, label: string) => (
		<Button
			variant="ghost"
			size="sm"
			aria-pressed={decision === value}
			aria-label={`${label} · ${row.code}`}
			onClick={() => onDecide(value)}
			className={cn(
				'min-h-9 rounded-sm px-3',
				decision === value && 'border-brand-ink bg-brand-ink text-surface hover:bg-brand-ink hover:text-surface',
			)}
		>
			{label}
		</Button>
	);
	return (
		<div className="flex gap-1.5">
			{option('pay', 'Pagar con alerta')}
			{option('skip', 'No pagar')}
		</div>
	);
}

/** A2a · Revisar antes de pagar. */
export function PaymentReviewScreen() {
	const [id] = useState(() => new URLSearchParams(currentSearch()).get('pago') ?? '');
	const [payment, setPayment] = useState<Payment | null>(() => getPayment(id));
	const [tab, setTab] = useState<Tab>('yellow');
	const counts = reviewCounts();

	useEffect(() => {
		if (payment?.status === 'paid') replaceWith(resultPath(payment.id));
	}, [payment]);

	if (!payment) {
		return (
			<div className="flex flex-col gap-4">
				<PageHeader title="No encontramos ese pago" back={{ label: 'Pagos', href: PAYMENTS_PATH }} />
			</div>
		);
	}
	if (payment.status !== 'review') return null;

	const reviewRows: ReadonlyArray<Row> = getReviewRows();
	const rows = tab === 'green' ? greenRows : reviewRows.filter((r) => r.group === tab);
	const pending = pendingDecisions(payment);

	function onDecide(code: string, decision: Decision) {
		setPayment(decide(id, code, decision));
	}

	function send() {
		confirmPayment(id);
		navigateTo(resultPath(id));
	}

	return (
		<>
			<PageHeader
				title={`Revisar antes de pagar · ${payment.id}`}
				description={`${payment.support} · ${formatMoney(payment.amount)} por persona · semáforo con la tabla de compatibilidad versión ${COMPATIBILITY_VERSION}`}
			/>
			<div className="grid grid-cols-2 gap-3 lg:flex lg:gap-4">
				<Stat action value={formatCount(counts.green)} label="Verde · se pagan" />
				<Stat value={formatCount(counts.yellow)} label="Amarillo · decides tú" />
				<Stat value={formatCount(counts.red)} label="Rojo · no se pagan" />
				<Stat value={formatCount(counts.wallet)} label="Billetera no coincide" />
			</div>
			<Segmented<Tab>
				label="Filtrar por resultado del semáforo"
				value={tab}
				onValueChange={setTab}
				className="grid-flow-row grid-cols-2 rounded-lg lg:inline-grid lg:w-fit lg:grid-flow-col lg:grid-cols-none lg:rounded-pill"
				options={[
					{ value: 'yellow', label: `Amarillo (${counts.yellow})` },
					{ value: 'red', label: `Rojo (${counts.red})` },
					{ value: 'wallet', label: `Billetera no coincide (${counts.wallet})` },
					{ value: 'green', label: 'Verde' },
				]}
			/>
			<DataTable<Row>
				caption="Personas del pago según el semáforo"
				rows={rows}
				getRowKey={(r) => r.code}
				columns={[
					{ header: 'Persona', rowHeader: true, cell: (r) => `${r.code} · ${r.maskedDocument}` },
					{ header: 'Por qué', cell: (r) => r.reason },
					{ header: 'Billetera', cell: (r) => r.wallet },
					{
						header: 'Decisión',
						cell: (r) => {
							if (r.group === 'yellow') {
								return (
									<DecisionButtons
										row={r}
										decision={payment.decisions[r.code]}
										onDecide={(d) => onDecide(r.code, d)}
									/>
								);
							}
							if (r.group === 'wallet') return <Badge variant="stop">No se paga</Badge>;
							if (r.group === 'red') return <Badge variant="stop">Rojo · SMS enviado</Badge>;
							return <Badge variant="ok">Se paga</Badge>;
						},
					},
				]}
			/>
			{tab === 'green' && (
				<p className="text-help text-text-muted">
					Se muestran {greenRows.length} de {formatCount(counts.green)} personas en verde.
				</p>
			)}
			<div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-8">
				<p className="max-w-160 text-help text-text-muted">
					Todo amarillo que pagues queda &quot;Con alerta&quot; y lo revisa la veeduría. A quien tiene la billetera a
					nombre de otra persona le llega un SMS para registrar una propia.{' '}
					<strong className="font-semibold text-text">Un segundo admin de tu entidad confirma el pago</strong> antes de
					que salga.
				</p>
				<div className="flex shrink-0 flex-col gap-2 lg:items-end">
					<Button variant="ink" disabled={pending > 0} onClick={send} className="px-9">
						Enviar a segundo admin
					</Button>
					{pending > 0 && (
						<p role="status" className="text-help text-text-muted">
							{pending === 1 ? 'Falta 1 amarillo por decidir' : `Faltan ${pending} amarillos por decidir`}
						</p>
					)}
				</div>
			</div>
		</>
	);
}
