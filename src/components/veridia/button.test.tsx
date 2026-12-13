import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { Button } from './button';

describe('Button', () => {
	// shadcn pinta el texto oscuro al pasar el mouse (`hover:text-foreground`): sobre un
	// fondo oscuro el texto dejaba de leerse. Cada variante fija su color de hover.
	test.each([
		['primary', 'hover:text-surface'],
		['ink', 'hover:text-surface'],
		['danger', 'hover:text-stop'],
	] as const)('la variante %s conserva su color de texto al pasar el mouse', (variant, hoverText) => {
		render(<Button variant={variant}>Entrar</Button>);
		const button = screen.getByRole('button', { name: 'Entrar' });

		expect(button).toHaveClass(hoverText);
		expect(button).not.toHaveClass('hover:text-foreground');
	});
});
