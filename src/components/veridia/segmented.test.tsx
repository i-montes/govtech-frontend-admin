import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, test } from 'vitest';
import { Segmented } from './segmented';

const options = [
	{ value: 'cc', label: 'Cédula' },
	{ value: 'ppt', label: 'PPT' },
] as const;

function Controlled() {
	const [value, setValue] = useState<'cc' | 'ppt'>('cc');
	return <Segmented label="Tipo de documento" options={options} value={value} onValueChange={setValue} />;
}

test('cambia de opción y nunca queda sin ninguna elegida', async () => {
	render(<Controlled />);
	const cedula = screen.getByRole('radio', { name: 'Cédula' });
	const ppt = screen.getByRole('radio', { name: 'PPT' });
	expect(screen.getByLabelText('Tipo de documento')).toContainElement(cedula);
	expect(cedula).toBeChecked();

	await userEvent.click(ppt);
	expect(ppt).toBeChecked();
	expect(cedula).not.toBeChecked();

	// Un segundo clic sobre la elegida no la deselecciona.
	await userEvent.click(ppt);
	expect(ppt).toBeChecked();
});
