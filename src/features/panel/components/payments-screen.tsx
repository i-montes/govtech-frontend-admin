import { useState } from 'react';

import { Badge } from '@/components/veridia/badge';
import { Button } from '@/components/veridia/button';
import { DataTable } from '@/components/veridia/data-table';
import { PageHeader } from '@/components/veridia/desktop-shell';
import { SelectField, TextField } from '@/components/veridia/field';
import { navigateTo } from '@/lib/navigation';
import { AMOUNT_PER_PERSON, LIST_FILE } from '@/mocks/panel-payments';
import { dayLabel, formatCount, formatMoney } from '../format';
import { listPayments, startPayment, type Payment } from '../payments';

export const PAYMENTS_PATH = '/panel/entidad/pagos';
export const reviewPath = (id: string) => `${PAYMENTS_PATH}/revisar?pago=${id}`;
export const resultPath = (id: string) => `${PAYMENTS_PATH}/resultado?pago=${id}`;

/** A2 · Pagos a billetera. */
export function PaymentsScreen() {
	const [payments] = useState(listPayments);

	return (
		<div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
			<div className="flex min-w-0 flex-1 flex-col gap-5.5">
				<PageHeader
					title="Pagos a billetera"
					description="El dinero va directo a la billetera virtual del comerciante. Antes de pagar, el semáforo revisa a cada persona."
				/>
				<DataTable<Payment>
					caption="Pagos de la entidad"
					rows={payments}
					getRowKey={(p) => p.id}
					columns={[
						{
							header: 'Pago',
							rowHeader: true,
							cell: (p) => (
								<a
									href={p.status === 'review' ? reviewPath(p.id) : resultPath(p.id)}
									className="hover:text-brand-blue hover:underline"
								>
									{p.id} · {dayLabel(p.createdOn)}
								</a>
							),
						},
						{ header: 'Apoyo', cell: (p) => `${p.support} · ${formatMoney(p.amount)}` },
						{ header: 'Personas', numeric: true, cell: (p) => formatCount(p.people) },
						{
							header: 'Estado',
							cell: (p) =>
								p.status === 'review' ? (
									<Badge variant="warn">Por revisar</Badge>
								) : (
									<Badge variant="ok">Pagado</Badge>
								),
						},
						{
							header: 'Confirmadas',
							numeric: true,
							cell: (p) => (p.status === 'paid' ? `${p.confirmedPercent ?? 0}%` : '—'),
						},
					]}
				/>
				<p className="text-help text-text-muted">
					Los apoyos en especie (mercados, kits) se siguen entregando en el punto con la app del funcionario.
				</p>
			</div>

			<section
				aria-labelledby="nuevo-pago"
				className="flex w-full shrink-0 flex-col gap-4 rounded-xl bg-surface p-6 shadow-soft lg:w-panel"
			>
				<h2 id="nuevo-pago" className="text-status-title">
					Nuevo pago
				</h2>
				<SelectField label="Apoyo" options={[{ value: 'dinero', label: 'Apoyo en dinero' }]} defaultValue="dinero" />
				<SelectField
					label="Lista de personas"
					options={[{ value: LIST_FILE, label: LIST_FILE }]}
					defaultValue={LIST_FILE}
				/>
				<TextField
					label="Monto por persona"
					readOnly
					value={`${formatMoney(AMOUNT_PER_PERSON)} · lo fija la entidad`}
				/>
				<p className="text-help text-text-muted">
					Solo se paga a billeteras a nombre del mismo documento. Rojo no se paga; amarillo espera tu decisión.
				</p>
				<Button variant="ink" block onClick={() => navigateTo(reviewPath(startPayment()))}>
					Revisar con el semáforo
				</Button>
			</section>
		</div>
	);
}
