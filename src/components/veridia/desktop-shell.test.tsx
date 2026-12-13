import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';

import { PanelTopBar, Sidebar, type SidebarItem } from './desktop-shell';

const items: SidebarItem[] = [
	{ label: 'Cargar listas', icon: null, href: '/panel/entidad/lista' },
	{ label: 'Pagos', icon: null, href: '/panel/entidad/pagos' },
];

describe('navegación del panel', () => {
	test('el menú lateral marca la sección actual', () => {
		render(<Sidebar org="Alcaldía de Cali" items={items} current="/panel/entidad/pagos" />);
		expect(screen.getByRole('link', { name: 'Pagos' })).toHaveAttribute('aria-current', 'page');
		expect(screen.getByRole('link', { name: 'Cargar listas' })).not.toHaveAttribute('aria-current');
	});

	test('en el celular el menú se abre desde la barra, marca la sección y se cierra', async () => {
		const user = userEvent.setup();
		render(
			<PanelTopBar
				org="Alcaldía de Cali"
				items={items}
				current="/panel/entidad/pagos"
				footer={<button type="button">Cerrar sesión</button>}
			/>,
		);
		expect(screen.getByText('Alcaldía de Cali')).toBeInTheDocument();
		expect(screen.queryByRole('link', { name: 'Pagos' })).not.toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Menú' }));
		const dialog = await screen.findByRole('dialog', { name: /Menú del panel, estás en Pagos/ });
		expect(dialog).toBeInTheDocument();
		expect(screen.getByRole('link', { name: 'Pagos' })).toHaveAttribute('aria-current', 'page');
		expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Cerrar menú' }));
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});
});
