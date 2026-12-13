import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { Callout } from './callout';

test('siempre lleva ícono y muestra la acción del aviso enmascarado', () => {
	const { container } = render(
		<Callout variant="masked" action={<button type="button">Ver con motivo</button>}>
			Nombre y celular ocultos
		</Callout>,
	);

	expect(screen.getByText('Nombre y celular ocultos')).toBeInTheDocument();
	expect(screen.getByRole('button', { name: 'Ver con motivo' })).toBeInTheDocument();
	expect(container.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
});
