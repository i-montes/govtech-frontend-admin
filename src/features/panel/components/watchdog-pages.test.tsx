import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { navigateTo, replaceWith } from '@/lib/navigation';
import { panelHandlers } from '@/test/panel-handlers';
import { server } from '@/test/server';
import { DEMO_PANEL_CODE, demoPanelAccounts, httpPanelAuth } from '../auth';
import { entityAlerts, getAlert, viewPersonalData } from '../oversight';
import { savePanelSession } from '../session';
import { getSampleDelivery, listDecisions } from '../watchdog';
import { AdminLogPage, CallPage, DecisionReviewPage, DecisionsPage, SamplePage } from './panel-pages';

vi.mock('@/lib/navigation', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/lib/navigation')>()),
	navigateTo: vi.fn(),
	replaceWith: vi.fn(),
}));

async function signIn(role: keyof typeof demoPanelAccounts) {
	const request = await httpPanelAuth.requestCode(demoPanelAccounts[role]);
	if (request.status !== 'sent') throw new Error('sin código');
	const result = await httpPanelAuth.verifyCode({ requestId: request.requestId, code: DEMO_PANEL_CODE });
	if (result.status !== 'ok') throw new Error('sin sesión');
	savePanelSession(result.session);
}

const at = (path: string) => window.history.pushState({}, '', path);

beforeEach(async () => {
	vi.mocked(navigateTo).mockClear();
	vi.mocked(replaceWith).mockClear();
	sessionStorage.clear();
	server.use(...panelHandlers());
	await signIn('veeduria');
	at('/panel/veeduria');
});

describe('V3 · decisiones de duplicados', () => {
	test('muestra las cifras, la pestaña activa y la decisión en muestra con su enlace', async () => {
		render(<DecisionsPage />);
		const table = await screen.findByRole('table', { name: 'Decisiones de duplicados de todas las entidades' });
		expect(screen.getByRole('link', { name: 'Decisiones de duplicados' })).toHaveAttribute('aria-current', 'page');
		expect(screen.getByText('En la muestra sin revisar').previousSibling).toHaveTextContent('1');
		expect(within(table).getByRole('link', { name: 'D-221' })).toHaveAttribute('href', '/panel/veeduria/decisiones/revisar?codigo=D-221');
		const d214 = within(table).getByRole('rowheader', { name: 'D-214' }).closest('tr')!;
		expect(within(d214).getByText('Alerta abierta')).toBeInTheDocument();
	});

	test('la entidad no ve las decisiones de la veeduría', async () => {
		sessionStorage.clear();
		await signIn('entidad');
		render(<DecisionsPage />);
		await waitFor(() => expect(replaceWith).toHaveBeenCalledWith('/panel/entidad/pagos'));
	});
});

describe('V4 · revisar decisión', () => {
	beforeEach(() => at('/panel/veeduria/decisiones/revisar?codigo=D-221'));

	test('muestra los registros sin el nombre y la decisión del admin', async () => {
		render(<DecisionReviewPage />);
		expect(await screen.findByRole('heading', { name: 'D-221 · Posible duplicado, certeza media' })).toBeInTheDocument();
		expect(screen.getByText('Cédula ···· 1290')).toBeInTheDocument();
		expect(screen.queryByText('Nombre')).not.toBeInTheDocument();
		expect(screen.getByText('Decisión del admin: no es la misma persona')).toBeInTheDocument();
	});

	test('validar exige la nota', async () => {
		const user = userEvent.setup();
		render(<DecisionReviewPage />);
		await user.click(await screen.findByRole('button', { name: 'Validar decisión' }));
		expect(screen.getByText('Escribe qué revisaste (mínimo 10 caracteres)')).toBeInTheDocument();

		await user.type(screen.getByLabelText('Nota de la veeduría'), 'Revisé los dos puestos');
		await user.click(screen.getByRole('button', { name: 'Validar decisión' }));
		expect(screen.getByRole('status')).toHaveTextContent('Validaste la decisión.');
		expect(screen.queryByRole('button', { name: 'Validar decisión' })).not.toBeInTheDocument();
		expect(listDecisions().find((d) => d.code === 'D-221')!.status).toBe('validated');
	});

	test('abrir alerta la manda a la entidad', async () => {
		const user = userEvent.setup();
		render(<DecisionReviewPage />);
		await user.type(await screen.findByLabelText('Nota de la veeduría'), 'Tienen el mismo puesto en el censo');
		await user.click(screen.getByRole('button', { name: 'Abrir alerta sobre esta decisión' }));
		expect(screen.getByRole('status')).toHaveTextContent('Abriste una alerta. La entidad debe responderla.');
		expect(entityAlerts().find((a) => a.code === 'D-221')).toMatchObject({ status: 'open' });
	});
});

describe('V5 · muestra para llamar', () => {
	test('cada entrega tiene la acción que le corresponde', async () => {
		render(<SamplePage />);
		const table = await screen.findByRole('table', { name: 'Muestra de entregas para llamar' });
		expect(within(table).getByRole('link', { name: 'Llamar · E-8C21' })).toHaveAttribute('href', '/panel/veeduria/muestra/llamada?codigo=E-8C21');
		expect(within(table).getByRole('link', { name: 'Reintentar · E-6F02' })).toBeInTheDocument();
		expect(within(table).getByRole('link', { name: 'Ver alerta · E-5B77' })).toHaveAttribute('href', '/panel/veeduria/bandeja');
		const confirmed = within(table).getByRole('rowheader', { name: 'E-7A10' }).closest('tr')!;
		expect(within(confirmed).queryByRole('link')).not.toBeInTheDocument();
		expect(screen.getByText('No coinciden').previousSibling).toHaveTextContent('1');
	});
});

describe('V6 · registrar llamada', () => {
	test('el guion nombra el apoyo, la entidad y la fecha', async () => {
		at('/panel/veeduria/muestra/llamada?codigo=E-8C21');
		render(<CallPage />);
		expect(await screen.findByText('Pregunta: “¿Recibió un mercado de la Alcaldía de Cali el 9 de diciembre?”')).toBeInTheDocument();
		expect(screen.getByRole('radio', { name: 'Confirmó la entrega' })).toHaveAttribute('aria-checked', 'true');
	});

	test('guardar "no la recibió" abre la alerta y vuelve a la muestra', async () => {
		const user = userEvent.setup();
		at('/panel/veeduria/muestra/llamada?codigo=E-8C21');
		render(<CallPage />);
		await user.click(await screen.findByRole('radio', { name: 'Dice que no la recibió' }));
		await user.type(screen.getByLabelText('Nota'), 'Dice que ese día no fue');
		await user.click(screen.getByRole('button', { name: 'Guardar resultado' }));

		expect(navigateTo).toHaveBeenCalledWith('/panel/veeduria/muestra');
		expect(getSampleDelivery('E-8C21')!.status).toBe('mismatch');
		expect(getAlert('E-8C21')!.status).toBe('open');
		expect(entityAlerts().map((a) => a.code)).toContain('E-8C21');
	});

	test('una entrega con resultado no se vuelve a registrar', async () => {
		at('/panel/veeduria/muestra/llamada?codigo=E-7A10');
		render(<CallPage />);
		expect(await screen.findByText('Esta entrega ya tiene resultado: confirmó.')).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Guardar resultado' })).not.toBeInTheDocument();
	});
});

describe('V7 · bitácora de admins', () => {
	test('lista las acciones y las filtra', async () => {
		const user = userEvent.setup();
		viewPersonalData('E-7F3A', 'Confirmar el celular');
		render(<AdminLogPage />);
		const table = await screen.findByRole('table', { name: 'Bitácora de acciones de los admins' });
		expect(within(table).getByText('E-7F3A · motivo: Confirmar el celular')).toBeInTheDocument();
		expect(within(table).getByRole('link', { name: 'E-7F3A' })).toHaveAttribute('href', '/panel/veeduria/caso?codigo=E-7F3A');

		await user.selectOptions(screen.getByLabelText('Entidad'), 'Privado');
		const rows = within(screen.getByRole('table', { name: 'Bitácora de acciones de los admins' })).getAllByRole('row');
		expect(rows).toHaveLength(2);
		expect(within(rows[1]!).getByText('D-214 · no es la misma persona')).toBeInTheDocument();

		await user.selectOptions(screen.getByLabelText('Admin'), 'V-02');
		expect(screen.getByText('No hay acciones con estos filtros.')).toBeInTheDocument();
	});
});
