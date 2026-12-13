import { useState } from 'react';
import { Plus } from 'lucide-react';

import { Badge } from '@/components/veridia/badge';
import { Button } from '@/components/veridia/button';
import { DataTable } from '@/components/veridia/data-table';
import { PageHeader } from '@/components/veridia/desktop-shell';
import { zoneLabel } from '@/lib/zones';
import type { DeliveryPoint, Support, SupportMode } from '@/mocks/panel-entity';
import { activeOfficersAt, loadEntity } from '../entity';

export const SUPPORTS_PATH = '/panel/entidad/apoyos';
export const NEW_SUPPORT_PATH = '/panel/entidad/apoyos/nuevo';
export const NEW_POINT_PATH = '/panel/entidad/apoyos/punto';

export const modeLabel: Record<SupportMode, string> = { units: 'Unidades', money: 'Monto' };

/** A3 · Apoyos y puntos. */
export function SupportsScreen() {
	const [state] = useState(loadEntity);

	return (
		<>
			<PageHeader
				title="Apoyos y puntos"
				description="Qué entrega tu entidad y dónde. Es lo que ve el funcionario al iniciar su jornada."
				actions={
					<Button variant="ink" href={NEW_SUPPORT_PATH}>
						<Plus aria-hidden />
						Agregar apoyo
					</Button>
				}
			/>
			<h2 className="text-heading">Tipos de apoyo</h2>
			<DataTable<Support>
				caption="Tipos de apoyo"
				rows={state.supports}
				getRowKey={(s) => s.id}
				columns={[
					{ header: 'Apoyo', rowHeader: true, cell: (s) => s.name },
					{ header: 'Se entrega como', cell: (s) => modeLabel[s.mode] },
					{ header: 'Valor por persona', cell: (s) => s.value },
					{
						header: 'Estado',
						cell: (s) =>
							s.active ? <Badge variant="ok">Activo</Badge> : <Badge variant="none">Pausado</Badge>,
					},
				]}
			/>
			<div className="flex flex-wrap items-center justify-between gap-4">
				<h2 className="text-heading">
					Puntos de entrega{' '}
					<span className="text-label font-normal text-text-muted">· solo para apoyos en especie</span>
				</h2>
				<Button variant="ghost" href={NEW_POINT_PATH}>
					<Plus aria-hidden />
					Agregar punto
				</Button>
			</div>
			<DataTable<DeliveryPoint>
				caption="Puntos de entrega"
				rows={state.points}
				getRowKey={(p) => p.id}
				columns={[
					{ header: 'Punto', rowHeader: true, cell: (p) => p.name },
					{ header: 'Zona', cell: (p) => zoneLabel(p.zone) },
					{ header: 'Funcionarios activos', cell: (p) => activeOfficersAt(state, p.id) },
					{ header: 'Horario', cell: (p) => `${p.opens} – ${p.closes}` },
				]}
			/>
		</>
	);
}
