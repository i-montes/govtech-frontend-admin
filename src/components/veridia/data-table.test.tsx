import { render, screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { setScreenWidth } from '@/test/media';
import { DataTable, type DataTableColumn } from './data-table';

interface Row {
	code: string;
	type: string;
	note: string;
}

const rows: Row[] = [
	{ code: 'E-7F3A', type: 'Entrega no reconocida', note: 'nota larga' },
	{ code: 'E-91B0', type: 'Posible cobro indebido', note: 'otra nota' },
];

const columns: DataTableColumn<Row>[] = [
	{ header: 'Tipo', cell: (row) => row.type },
	{ header: 'Código', cell: (row) => row.code, rowHeader: true },
	{ header: 'Nota', cell: (row) => row.note, hideOnMobile: true },
	{ header: '', cell: (row) => <a href={`/caso?codigo=${row.code}`}>Revisar {row.code}</a> },
];

function renderTable(list: Row[] = rows) {
	render(<DataTable caption="Alertas" columns={columns} rows={list} getRowKey={(row) => row.code} empty="No hay alertas." />);
}



describe('DataTable', () => {
	test('en escritorio es una tabla con todas las columnas', () => {
		setScreenWidth(1440);
		renderTable();
		const table = screen.getByRole('table', { name: 'Alertas' });
		expect(within(table).getAllByRole('row')).toHaveLength(3);
		expect(within(table).getByRole('columnheader', { name: 'Nota' })).toBeInTheDocument();
		expect(within(table).getByRole('rowheader', { name: 'E-7F3A' })).toBeInTheDocument();
	});

	test('en el celular cada fila es una tarjeta: código de título, columnas como etiqueta y valor', () => {
		setScreenWidth(390);
		renderTable();
		expect(screen.queryByRole('table')).not.toBeInTheDocument();
		const cards = within(screen.getByRole('region', { name: 'Alertas' })).getAllByRole('listitem');
		expect(cards).toHaveLength(2);

		const first = within(cards[0]!);
		expect(first.getByText('E-7F3A')).toBeInTheDocument();
		expect(first.getByText('Tipo')).toBeInTheDocument();
		expect(first.getByText('Entrega no reconocida')).toBeInTheDocument();
		// Las acciones van sin etiqueta y las columnas secundarias se ocultan.
		expect(first.getByRole('link', { name: 'Revisar E-7F3A' })).toBeInTheDocument();
		expect(first.queryByText('nota larga')).not.toBeInTheDocument();
	});

	test('en el celular sin filas muestra el texto de vacío', () => {
		setScreenWidth(390);
		renderTable([]);
		expect(screen.getByText('No hay alertas.')).toBeInTheDocument();
		expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
	});
});
