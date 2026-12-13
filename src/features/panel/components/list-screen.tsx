import { useRef, useState, type DragEvent } from 'react';

import { Badge } from '@/components/veridia/badge';
import { Button } from '@/components/veridia/button';
import { Callout } from '@/components/veridia/callout';
import { DataTable } from '@/components/veridia/data-table';
import { PageHeader } from '@/components/veridia/desktop-shell';
import { Stat } from '@/components/veridia/stat';
import { cn } from '@/lib/utils';
import type { DuplicateCase } from '@/mocks/panel-list';
import { dayTimeLabel, formatCount } from '../format';
import {
	getDuplicates,
	isListFile,
	LIST_EXTENSIONS,
	loadList,
	pendingReviews,
	publishList,
	stats,
	uploadList,
	type ListState,
} from '../list';

export const LIST_PATH = '/panel/entidad/lista';
export const duplicatePath = (code: string) => `${LIST_PATH}/duplicado?codigo=${code}`;

function Action({ item, state }: { item: DuplicateCase; state: ListState }) {
	if (item.certainty === 'high') return <Badge variant="ink">Unificado</Badge>;
	const decided = state.decisions[item.code];
	if (decided?.decision === 'merge') return <Badge variant="ink">Unificado</Badge>;
	if (decided?.decision === 'distinct') return <Badge variant="none">Son distintas</Badge>;
	return (
		<a
			href={duplicatePath(item.code)}
			aria-label={`Revisar ${item.code}`}
			className="font-semibold text-brand-blue hover:underline"
		>
			Revisar
		</a>
	);
}

/** A1 · Cargar lista. */
export function ListScreen() {
	const [state, setState] = useState(loadList);
	const [fileError, setFileError] = useState<string | null>(null);
	const [dragging, setDragging] = useState(false);
	const input = useRef<HTMLInputElement>(null);
	const numbers = stats();
	const pending = pendingReviews(state);

	function receive(file: File | undefined) {
		if (!file) return;
		if (!isListFile(file.name)) {
			setFileError(`Sube el archivo en Excel o CSV (${LIST_EXTENSIONS.join(', ')}).`);
			return;
		}
		setFileError(null);
		setState(uploadList(file.name));
	}

	function onDrop(event: DragEvent) {
		event.preventDefault();
		setDragging(false);
		receive(event.dataTransfer.files[0]);
	}

	return (
		<>
			<PageHeader
				title="Cargar lista"
				description="Sube la lista de tu entidad como la tengas: Excel o CSV. Temis la limpia y la cruza con las demás."
			/>
			<div
				onDragOver={(event) => {
					event.preventDefault();
					setDragging(true);
				}}
				onDragLeave={() => setDragging(false)}
				onDrop={onDrop}
				className={cn(
					'flex flex-col items-center gap-3 rounded-lg border-[1.5px] border-dashed border-border-strong px-6 py-3',
					dragging && 'border-brand-blue bg-tint',
				)}
			>
				<p className="text-heading">Arrastra el archivo aquí</p>
				<Button variant="ghost" onClick={() => input.current?.click()}>
					Seleccionar archivo
				</Button>
				<input
					ref={input}
					type="file"
					accept={LIST_EXTENSIONS.join(',')}
					aria-label="Archivo de la lista"
					className="sr-only"
					onChange={(event) => {
						receive(event.target.files?.[0]);
						event.target.value = '';
					}}
				/>
				{fileError && (
					<p role="alert" className="text-help text-stop">
						{fileError}
					</p>
				)}
			</div>

			<p className="flex flex-col gap-1 px-4 text-label font-normal text-text-muted lg:flex-row lg:items-baseline lg:gap-3">
				<span className="font-semibold text-text">{state.file.name}</span>
				Subido {dayTimeLabel(state.file.uploadedAt)} · procesado por Temis
			</p>

			<div className="grid grid-cols-2 gap-3 lg:flex lg:gap-4">
				<Stat value={formatCount(numbers.valid)} label="Registros válidos" />
				<Stat action value={formatCount(numbers.duplicates)} label="Posibles duplicados" />
				<Stat value={formatCount(numbers.inconsistencies)} label="Inconsistencias" />
				<Stat value={formatCount(numbers.withoutCensus)} label="Sin respaldo en censos" />
			</div>

			<div className="flex flex-col gap-1 lg:flex-row lg:items-baseline lg:justify-between lg:gap-4">
				<h2 className="text-heading">Posibles duplicados por revisar</h2>
				<p className="text-help text-text-muted">Certeza media pasa a revisión humana; tu decisión queda firmada</p>
			</div>
			<DataTable<DuplicateCase>
				caption="Posibles duplicados por revisar"
				rows={getDuplicates()}
				getRowKey={(c) => c.code}
				columns={[
					{ header: 'Código', rowHeader: true, cell: (c) => `${c.code} · ${c.maskedDocument}` },
					{ header: 'Coincide con', cell: (c) => c.matchesWith },
					{ header: 'Por qué', cell: (c) => c.reason },
					{
						header: 'Certeza',
						cell: (c) =>
							c.certainty === 'high' ? (
								<Badge variant="ink">Alta · {c.percent}%</Badge>
							) : (
								<Badge variant="warn">Media · {c.percent}%</Badge>
							),
					},
					{ header: 'Acción', cell: (c) => <Action item={c} state={state} /> },
				]}
			/>

			{state.publishedAt ? (
				<Callout variant="info">
					Lista publicada {dayTimeLabel(state.publishedAt)}. Ya se puede usar para pagar.
				</Callout>
			) : (
				<div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
					<p className="text-help text-text-muted">
						La lista se puede usar para pagar cuando no queden duplicados por revisar. Publicarla no expone datos
						personales.
					</p>
					<Button
						variant="ink"
						disabled={pending > 0}
						onClick={() => setState(publishList())}
						className="shrink-0 px-9"
					>
						{pending > 0 ? `Publicar lista (${pending} por revisar)` : 'Publicar lista'}
					</Button>
				</div>
			)}
		</>
	);
}
