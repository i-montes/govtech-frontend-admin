import { useState } from 'react';

import { DataTable } from '@/components/veridia/data-table';
import { SelectField } from '@/components/veridia/field';
import { LOG_PATH, activityDateLabel, adminActivity, type AdminActivity } from '../watchdog';
import { InboxHeader } from './inbox-screen';

const ALL = 'all';
const unique = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b, 'es'));

/** V7 · Bitácora de admins: no se edita ni se borra. */
export function AdminLogScreen() {
	const [activity] = useState(adminActivity);
	const [filters, setFilters] = useState({ entity: ALL, admin: ALL, action: ALL });
	const rows = activity
		.filter((a) => filters.entity === ALL || a.entity === filters.entity)
		.filter((a) => filters.admin === ALL || a.admin === filters.admin)
		.filter((a) => filters.action === ALL || a.action === filters.action);
	const options = (all: string, values: string[]) => [
		{ value: ALL, label: all },
		...unique(values).map((v) => ({ value: v, label: v })),
	];

	return (
		<>
			<InboxHeader current={LOG_PATH} />
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
				<SelectField
					label="Entidad"
					value={filters.entity}
					onChange={(e) => setFilters({ ...filters, entity: e.target.value })}
					options={options('Todas', activity.map((a) => a.entity))}
				/>
				<SelectField
					label="Admin"
					value={filters.admin}
					onChange={(e) => setFilters({ ...filters, admin: e.target.value })}
					options={options('Todos', activity.map((a) => a.admin))}
				/>
				<SelectField
					label="Tipo de acción"
					value={filters.action}
					onChange={(e) => setFilters({ ...filters, action: e.target.value })}
					options={options('Todas', activity.map((a) => a.action))}
				/>
			</div>
			<DataTable<AdminActivity>
				caption="Bitácora de acciones de los admins"
				rows={rows}
				getRowKey={(a) => `${a.at}-${a.action}-${a.detail}`}
				empty="No hay acciones con estos filtros."
				columns={[
					{ header: 'Fecha', rowHeader: true, cell: (a) => activityDateLabel(a.at) },
					{ header: 'Admin', cell: (a) => a.admin },
					{ header: 'Entidad', cell: (a) => a.entity },
					{ header: 'Acción', cell: (a) => a.action },
					{
						header: 'Detalle',
						cell: (a) =>
							a.href ? (
								<a href={a.href} className="font-semibold text-brand-blue hover:underline">
									{a.detail}
								</a>
							) : (
								a.detail
							),
					},
				]}
			/>
			<p className="text-label font-normal text-text-muted">
				La bitácora no se puede editar ni borrar. Cada acción guarda quién, qué y cuándo.
			</p>
		</>
	);
}
