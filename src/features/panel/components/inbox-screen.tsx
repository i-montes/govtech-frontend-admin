import { useState } from 'react';

import { Badge } from '@/components/veridia/badge';
import { DataTable } from '@/components/veridia/data-table';
import { PageHeader } from '@/components/veridia/desktop-shell';
import { SelectField } from '@/components/veridia/field';
import { Stat } from '@/components/veridia/stat';
import { Tabs } from '@/components/veridia/tabs';
import { oversightEntities, type AlertStatus, type OversightAlert } from '@/mocks/panel-oversight';
import { formatCount } from '../format';
import { ALL, alertCounts, alertKinds, defaultFilters, listAlerts, type AlertFilters, type StatusFilter } from '../oversight';

export const INBOX_PATH = '/panel/veeduria/bandeja';
export const casePath = (code: string) => `/panel/veeduria/caso?codigo=${code}`;
export const chargePath = (code: string) => `/panel/veeduria/cobro?codigo=${code}`;

const inboxTabs = [
	{ label: 'Alertas', href: INBOX_PATH },
	{ label: 'Decisiones de duplicados', href: '/panel/veeduria/decisiones' },
	{ label: 'Bitácora de admins', href: '/panel/veeduria/bitacora' },
	{ label: 'Muestra para llamar', href: '/panel/veeduria/muestra' },
];

/** Encabezado común de las pestañas de la bandeja (V1, V3, V5, V7). */
export function InboxHeader({ current }: { current: string }) {
	return (
		<>
			<PageHeader
				title="Bandeja de control"
				description="Alertas, decisiones de duplicados y acciones de los admins de todas las entidades."
			/>
			<Tabs label="Bandeja" items={inboxTabs} current={current} />
		</>
	);
}

export const statusBadge: Record<AlertStatus, { variant: 'stop' | 'warn' | 'ok'; label: string }> = {
	open: { variant: 'stop', label: 'Abierta' },
	answered: { variant: 'warn', label: 'Respondida' },
	audited: { variant: 'ok', label: 'Auditada' },
};

function detailPath(alert: OversightAlert) {
	if (alert.detail === 'case') return casePath(alert.code);
	if (alert.detail === 'charge') return chargePath(alert.code);
	return null;
}

const statusOptions: Array<{ value: StatusFilter; label: string }> = [
	{ value: 'pending', label: 'Sin auditar' },
	{ value: 'open', label: 'Abiertas' },
	{ value: 'answered', label: 'Respondidas' },
	{ value: 'audited', label: 'Auditadas' },
	{ value: 'all', label: 'Todas' },
];

function isStatusFilter(value: string): value is StatusFilter {
	return statusOptions.some((o) => o.value === value);
}

/** V1 · Bandeja de control: alertas. */
export function InboxScreen() {
	const [filters, setFilters] = useState<AlertFilters>(defaultFilters);
	const alerts = listAlerts(filters);
	const counts = alertCounts();

	return (
		<>
			<InboxHeader current={INBOX_PATH} />
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
				<SelectField
					label="Entidad"
					value={filters.entity}
					onChange={(e) => setFilters({ ...filters, entity: e.target.value })}
					options={[{ value: ALL, label: 'Todas' }, ...oversightEntities.map((e) => ({ value: e, label: e }))]}
				/>
				<SelectField
					label="Tipo de alerta"
					value={filters.kind}
					onChange={(e) => setFilters({ ...filters, kind: e.target.value })}
					options={[{ value: ALL, label: 'Todos' }, ...alertKinds().map((k) => ({ value: k, label: k }))]}
				/>
				<SelectField
					label="Estado"
					value={filters.status}
					onChange={(e) => {
						const value = e.target.value;
						if (isStatusFilter(value)) setFilters({ ...filters, status: value });
					}}
					options={statusOptions}
				/>
			</div>
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
				<Stat action value={formatCount(counts.open)} label="Abiertas sin respuesta" />
				<Stat value={formatCount(counts.answered)} label="Respondidas por la entidad" />
				<Stat value={formatCount(counts.audited)} label="Auditadas este mes" />
			</div>
			<DataTable<OversightAlert>
				caption="Alertas de todas las entidades"
				rows={alerts}
				getRowKey={(a) => a.code}
				empty="No hay alertas con estos filtros."
				columns={[
					{
						header: 'Código',
						rowHeader: true,
						cell: (a) => {
							const href = detailPath(a);
							return href ? (
								<a href={href} className="text-brand-blue underline-offset-2 hover:underline">
									{a.code}
								</a>
							) : (
								a.code
							);
						},
					},
					{ header: 'Tipo', cell: (a) => a.type },
					{ header: 'Entidad', cell: (a) => a.entity },
					{ header: 'Origen', cell: (a) => a.origin },
					{
						header: 'Estado',
						cell: (a) => <Badge variant={statusBadge[a.status].variant}>{statusBadge[a.status].label}</Badge>,
					},
				]}
			/>
		</>
	);
}
