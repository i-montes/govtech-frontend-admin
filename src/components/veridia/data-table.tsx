import type { Key, ReactNode } from 'react';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

export interface DataTableColumn<T> {
	header: ReactNode;
	cell: (row: T) => ReactNode;
	/** Cifras: alineadas a la derecha y tabulares. */
	numeric?: boolean;
	/** La celda identifica la fila (código anónimo): se pinta como `th`. */
	rowHeader?: boolean;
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

/** Lista del panel dentro de una tarjeta blanca, sin bordes exteriores. */
export function DataTable<T>({ caption, columns, rows, getRowKey, empty, className }: DataTableProps<T>) {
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
