import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, test } from 'vitest';
import { OptionList } from './option';

const reasons = [
	{ value: 'sin-documento', label: 'No trae el documento físico' },
	{ value: 'otro', label: 'Otro (escribir)' },
] as const;

function Controlled() {
	const [value, setValue] = useState<(typeof reasons)[number]['value'] | null>(null);
	return <OptionList label="Motivo" options={reasons} value={value} onValueChange={setValue} />;
}

test('empieza sin elección y marca solo la opción tocada', async () => {
	render(<Controlled />);
	const group = screen.getByRole('radiogroup', { name: 'Motivo' });
	const radios = screen.getAllByRole('radio');
	expect(group).toBeInTheDocument();
	radios.forEach((radio) => expect(radio).not.toBeChecked());

	await userEvent.click(screen.getByRole('radio', { name: 'Otro (escribir)' }));
	expect(screen.getByRole('radio', { name: 'Otro (escribir)' })).toBeChecked();
	expect(screen.getByRole('radio', { name: 'No trae el documento físico' })).not.toBeChecked();

	await userEvent.click(screen.getByRole('radio', { name: 'No trae el documento físico' }));
	expect(screen.getByRole('radio', { name: 'Otro (escribir)' })).not.toBeChecked();
});
