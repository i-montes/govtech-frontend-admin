import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, test, vi } from 'vitest';
import { CodeInput } from './code-input';

function Controlled(props: { masked?: boolean; onComplete?: (value: string) => void; error?: boolean; help?: string }) {
	const [value, setValue] = useState('');
	return <CodeInput label="Código de 4 dígitos" id="code" value={value} onChange={setValue} {...props} />;
}

describe('CodeInput', () => {
	test('acepta solo dígitos, hasta 4, y avisa al completar', async () => {
		const onComplete = vi.fn();
		render(<Controlled onComplete={onComplete} />);
		const input = screen.getByLabelText('Código de 4 dígitos');

		await userEvent.type(input, '1a2b345');

		expect(input).toHaveValue('1234');
		expect(onComplete).toHaveBeenCalledWith('1234');
		expect(screen.getByText('4')).toBeInTheDocument();
	});

	test('el PIN se muestra con puntos y no con los dígitos', async () => {
		const { container } = render(<Controlled masked />);
		await userEvent.type(screen.getByLabelText('Código de 4 dígitos'), '4321');

		expect(screen.queryByText('4')).not.toBeInTheDocument();
		expect(container.querySelectorAll('span.rounded-pill')).toHaveLength(4);
		expect(screen.getByLabelText('Código de 4 dígitos')).toHaveAttribute('autocomplete', 'off');
	});

	test('marca el error y lo enlaza con la ayuda', () => {
		render(<Controlled error help="Intento 2 de 3" />);
		const input = screen.getByLabelText('Código de 4 dígitos');

		expect(input).toHaveAttribute('aria-invalid', 'true');
		expect(input).toHaveAccessibleDescription('Intento 2 de 3');
	});
});
