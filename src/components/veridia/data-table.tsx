import type { Key, ReactNode } from 'react';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { breakpoints, useMediaQuery } from '@/hooks/use-media-query';
import { cn } from '@/lib/utils';

export interface DataTableColumn<T> {
	header: ReactNode;
	cell: (row: T) => ReactNode;
	/** Cifras: alineadas a la derecha y tabulares. */
	numeric?: boolean;
	/** La celda identifica la fila (código anónimo): se pinta como `th`. */
	rowHeader?: boolean;
	/** En el celular (tarjetas) no se muestra: dato secundario. */
	hideOnMobile?: boolean;
	className?: string;
}

interface DataTableProps<T> {
	/** Descripción de la tabla para lectores de pantalla. */
	caption: string;
	columns: ReadonlyArray<DataTableColumn<T>>;
	rows: ReadonlyArray<T>;
	getRowKey: (row: T) => Key;
	/** Texto cuando no hay filas. */
	empty?: ReactNode;
	className?: string;
}

const cellBase = 'p-4 text-label font-normal whitespace-normal';

/**
 * Lista del panel en el celular: cada fila es una tarjeta. La celda que identifica
 * la fila va como título; el resto, como pares "columna: valor". Una columna sin
 * encabezado (acciones) va al final, sin etiqueta.
 */
function CardList<T>({ caption, columns, rows, getRowKey, empty, className }: DataTableProps<T>) {
	const titleIndex = Math.max(
		0,
		columns.findIndex((column) => column.rowHeader),
	);
	const title = columns[titleIndex];
	const rest = columns.filter((column, index) => index !== titleIndex && !column.hideOnMobile);
	const labeled = rest.filter((column) => column.header !== '' && column.header != null);
	const unlabeled = rest.filter((column) => column.header === '' || column.header == null);

	return (
		<section aria-label={caption} className={cn('flex flex-col gap-3', className)}>
			{rows.length === 0 && empty ? (
				<p className="rounded-lg bg-surface p-5 text-center text-label font-normal text-text-muted shadow-soft">{empty}</p>
			) : (
				<ul className="flex flex-col gap-3">
					{rows.map((row) => (
						<li key={getRowKey(row)} className="flex flex-col gap-3 rounded-lg bg-surface p-4 shadow-soft">
							{title && <div className="text-label font-semibold">{title.cell(row)}</div>}
							{labeled.length > 0 && (
								<dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-label">
									{labeled.map((column, index) => (
										<div key={index} className="contents">
											<dt className="text-caption text-text-muted">{column.header}</dt>
											<dd className={cn('min-w-0 font-normal', column.numeric && 'tabular-nums')}>{column.cell(row)}</dd>
										</div>
									))}
								</dl>
							)}
							{unlabeled.map((column, index) => (
								<div key={index} className="text-label">
									{column.cell(row)}
								</div>
							))}
						</li>
					))}
				</ul>
			)}
		</section>
	);
}

/**
 * Lista del panel dentro de una tarjeta blanca, sin bordes exteriores. En
 * pantallas angostas se muestra como tarjetas (CardList).
 */
export function DataTable<T>(props: DataTableProps<T>) {
	const wide = useMediaQuery(breakpoints.md);
	return wide ? <FullTable {...props} /> : <CardList {...props} />;
}

function FullTable<T>({ caption, columns, rows, getRowKey, empty, className }: DataTableProps<T>) {
	return (
		<div className={cn('rounded-lg bg-surface p-2 shadow-soft', className)}>
			<Table className="text-label">
				<caption className="sr-only">{caption}</caption>
				<TableHeader className="[&_tr]:border-border">
					<TableRow className="hover:bg-transparent">
						{columns.map((column, index) => (
							<TableHead
								key={index}
								className={cn(
									'h-auto p-4 text-caption text-text-muted',
									column.numeric && 'text-right',
									column.className,
								)}
							>
								{column.header}
							</TableHead>
						))}
					</TableRow>
				</TableHeader>
				<TableBody>
					{rows.length === 0 && empty ? (
						<TableRow className="hover:bg-transparent">
							<TableCell colSpan={columns.length} className={cn(cellBase, 'text-center text-text-muted')}>
								{empty}
							</TableCell>
						</TableRow>
					) : (
						rows.map((row) => (
							<TableRow key={getRowKey(row)} className="border-border hover:bg-bg">
								{columns.map((column, index) => {
									const classes = cn(
										cellBase,
										column.numeric && 'text-right whitespace-nowrap tabular-nums',
										column.rowHeader && 'font-semibold whitespace-nowrap',
										column.className,
									);
									return column.rowHeader ? (
										<th key={index} scope="row" className={cn('text-left align-middle', classes)}>
											{column.cell(row)}
										</th>
									) : (
										<TableCell key={index} className={classes}>
											{column.cell(row)}
										</TableCell>
									);
								})}
							</TableRow>
						))
					)}
				</TableBody>
			</Table>
		</div>
	);
}
