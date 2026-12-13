import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { navigateTo, replaceWith } from '@/lib/navigation';
import { panelHandlers } from '@/test/panel-handlers';
import { server } from '@/test/server';
import { DEMO_PANEL_CODE, demoPanelAccounts, httpPanelAuth } from '../auth';
import { loadEntity } from '../entity';
import { getAlert } from '../oversight';
import { savePanelSession } from '../session';
import {
	CompatibilityPage,
	EntityAlertsPage,
	OfficersPage,
	PointFormPage,
	SupportFormPage,
	SupportsPage,
} from './panel-pages';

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
	await signIn('entidad');
	at('/panel/entidad');
});

describe('A3 · apoyos y puntos', () => {
	test('lista los apoyos con su estado y los puntos con sus funcionarios', async () => {
		render(<SupportsPage />);
		const supports = await screen.findByRole('table', { name: 'Tipos de apoyo' });
		const insumos = within(supports).getByRole('rowheader', { name: 'Insumos' }).closest('tr')!;
		expect(within(insumos).getByText('Pausado')).toBeInTheDocument();
		const points = screen.getByRole('table', { name: 'Puntos de entrega' });
		const centro = within(points).getByRole('rowheader', { name: 'Punto Centro' }).closest('tr')!;
		expect(within(centro).getByText('Comuna 3')).toBeInTheDocument();
		expect(within(centro).getByText('2')).toBeInTheDocument();
		expect(screen.getByRole('link', { name: 'Agregar apoyo' })).toHaveAttribute('href', '/panel/entidad/apoyos/nuevo');
		expect(screen.getByRole('link', { name: 'Agregar punto' })).toHaveAttribute('href', '/panel/entidad/apoyos/punto');
	});

	test('agregar apoyo valida, no repite nombres y vuelve a la lista', async () => {
		const user = userEvent.setup();
		render(<SupportFormPage />);
		await user.click(await screen.findByRole('button', { name: 'Guardar' }));
		expect(screen.getByText('Escribe el nombre del apoyo')).toBeInTheDocument();
		expect(screen.getByText('Escribe cuánto recibe cada persona')).toBeInTheDocument();

		await user.type(screen.getByLabelText('Nombre del apoyo'), 'Mercado');
		await user.type(screen.getByLabelText('Valor por persona'), '1 mercado');
		await user.click(screen.getByRole('button', { name: 'Guardar' }));
		expect(screen.getByText('Ya existe un apoyo con ese nombre')).toBeInTheDocument();

		await user.clear(screen.getByLabelText('Nombre del apoyo'));
		await user.type(screen.getByLabelText('Nombre del apoyo'), 'Kit escolar');
		await user.click(screen.getByRole('radio', { name: 'Una vez por mes' }));
		expect(screen.getByText('Si ya lo recibió este mes, el semáforo sale en rojo.')).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Guardar' }));

		expect(navigateTo).toHaveBeenCalledWith('/panel/entidad/apoyos');
		expect(loadEntity().supports.at(-1)).toMatchObject({ name: 'Kit escolar', frequency: 'monthly', mode: 'units' });
	});

	test('agregar punto pide zona, horario válido y al menos un funcionario', async () => {
		const user = userEvent.setup();
		render(<PointFormPage />);
		await user.type(await screen.findByLabelText('Nombre del punto'), 'Punto Aguablanca');
		await user.type(screen.getByLabelText('Dirección o referencia'), 'Parque del barrio');
		await user.selectOptions(screen.getByLabelText('Cierra'), '7:00');
		await user.click(screen.getByRole('button', { name: 'Guardar' }));

		expect(screen.getByText('Elige la comuna o zona')).toBeInTheDocument();
		expect(screen.getByText('Debe cerrar después de abrir')).toBeInTheDocument();
		expect(screen.getByText('Elige al menos un funcionario')).toBeInTheDocument();
		expect(screen.queryByText(/Paola Andrea Cuero/)).not.toBeInTheDocument();

		await user.selectOptions(screen.getByLabelText('Comuna o zona'), 'comuna-14');
		await user.selectOptions(screen.getByLabelText('Cierra'), '16:00');
		await user.click(screen.getByRole('checkbox', { name: /Carlos Rentería/ }));
		await user.click(screen.getByRole('button', { name: 'Guardar' }));

		expect(navigateTo).toHaveBeenCalledWith('/panel/entidad/apoyos');
		const state = loadEntity();
		expect(state.points.at(-1)).toMatchObject({ name: 'Punto Aguablanca', zone: 'comuna-14' });
		expect(state.officers.find((o) => o.id === 'F-012')!.pointId).toBe('punto-aguablanca');
	});
});

describe('A4 · compatibilidad', () => {
	test('muestra la tabla con dirección y el par sin regla en amarillo', async () => {
		render(<CompatibilityPage />);
		const table = await screen.findByRole('table', { name: /Tabla de compatibilidad/ });
		const kit = within(table).getByRole('rowheader', { name: 'Kit de trabajo' }).closest('tr')!;
		expect(within(kit).getByText('Amarillo · falta regla')).toBeInTheDocument();
		expect(screen.getByText('Versión 3')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Publicar versión 4' })).toBeInTheDocument();
	});

	test('publica una versión con motivo y no acepta una regla que ya está', async () => {
		const user = userEvent.setup();
		at('/panel/entidad/compatibilidad?recibio=kit&recibir=dinero');
		render(<CompatibilityPage />);
		expect(await screen.findByLabelText('Ya recibió')).toHaveValue('kit');
		expect(screen.getByLabelText('Va a recibir')).toHaveValue('dinero');

		await user.click(screen.getByRole('button', { name: 'Publicar versión 4' }));
		expect(screen.getByText('Escribe el motivo del cambio (mínimo 10 caracteres)')).toBeInTheDocument();

		await user.type(screen.getByLabelText('Motivo del cambio'), 'Decreto 123 de 2026');
		await user.click(screen.getByRole('button', { name: 'Publicar versión 4' }));

		expect(await screen.findByRole('status')).toHaveTextContent('Publicaste la versión 4.');
		expect(screen.getByText('Versión 4')).toBeInTheDocument();
		const kit = screen.getByRole('rowheader', { name: 'Kit de trabajo' }).closest('tr')!;
		expect(within(kit).queryByText('Amarillo · falta regla')).not.toBeInTheDocument();
		expect(within(kit).getAllByText('Verde')).toHaveLength(2);
		expect(getAlert('R-0042')!.status).toBe('answered');

		await user.type(screen.getByLabelText('Motivo del cambio'), 'Otra vez la misma regla');
		await user.click(screen.getByRole('button', { name: 'Publicar versión 5' }));
		expect(screen.getByText('Esa ya es la regla vigente para este par')).toBeInTheDocument();
		expect(loadEntity().compatibility.version).toBe(4);
	});

	test('la veeduría no entra a la configuración de la entidad', async () => {
		sessionStorage.clear();
		await signIn('veeduria');
		render(<CompatibilityPage />);
		await waitFor(() => expect(replaceWith).toHaveBeenCalledWith('/panel/veeduria/bandeja'));
	});
});

describe('A5 · funcionarios', () => {
	test('lista con celular enmascarado y las acciones según el estado', async () => {
		render(<OfficersPage />);
		const table = await screen.findByRole('table', { name: 'Funcionarios de la entidad' });
		const blocked = within(table).getByRole('rowheader', { name: 'Jhon Fredy Mina' }).closest('tr')!;
		expect(within(blocked).getByText('Bloqueado: 3 intentos')).toBeInTheDocument();
		expect(within(blocked).getByText('***3302')).toBeInTheDocument();
		expect(within(blocked).getByRole('button', { name: 'Desbloquear a Jhon Fredy Mina' })).toBeInTheDocument();
		expect(within(blocked).queryByRole('button', { name: /Cambiar celular/ })).not.toBeInTheDocument();
		const inactive = within(table).getByRole('rowheader', { name: 'Paola Andrea Cuero' }).closest('tr')!;
		expect(within(inactive).getByRole('button', { name: 'Reactivar a Paola Andrea Cuero' })).toBeInTheDocument();
	});

	test('desbloquear cambia el estado y avisa que queda en la bitácora', async () => {
		const user = userEvent.setup();
		render(<OfficersPage />);
		await user.click(await screen.findByRole('button', { name: 'Desbloquear a Jhon Fredy Mina' }));
		expect(screen.getByRole('status')).toHaveTextContent('Desbloqueaste a Jhon Fredy Mina. Queda en la bitácora.');
		const row = screen.getByRole('rowheader', { name: 'Jhon Fredy Mina' }).closest('tr')!;
		expect(within(row).getByText('Activo')).toBeInTheDocument();
	});

	test('crear funcionario valida los datos y lo agrega activo', async () => {
		const user = userEvent.setup();
		render(<OfficersPage />);
		await user.click(await screen.findByRole('button', { name: 'Crear funcionario' }));
		expect(screen.getByText('Escribe nombre y apellido')).toBeInTheDocument();
		expect(screen.getByText('Escribe la cédula, solo números')).toBeInTheDocument();
		expect(screen.getByText('Escribe un celular de 10 dígitos que empiece por 3')).toBeInTheDocument();
		expect(screen.getByText('Elige el punto de entrega')).toBeInTheDocument();
		expect(screen.getByText('Elige el apoyo que entrega')).toBeInTheDocument();
		// Los apoyos en dinero no se entregan en el punto.
		expect(within(screen.getByLabelText('Apoyo que entrega')).queryByText('Apoyo en dinero')).not.toBeInTheDocument();

		await user.type(screen.getByLabelText('Nombre completo'), 'Ana Lucía Riascos');
		await user.type(screen.getByLabelText('Tipo y número de documento'), '1144556677');
		await user.type(screen.getByLabelText('Celular registrado'), '300 123 4567');
		await user.selectOptions(screen.getByLabelText('Punto de entrega'), 'siloe');
		await user.selectOptions(screen.getByLabelText('Apoyo que entrega'), 'kit');
		await user.click(screen.getByRole('button', { name: 'Crear funcionario' }));

		expect(screen.getByRole('status')).toHaveTextContent('Creaste a Ana Lucía Riascos (F-032). Ya puede entrar desde ···4567.');
		const row = screen.getByRole('rowheader', { name: 'Ana Lucía Riascos' }).closest('tr')!;
		expect(within(row).getByText('Siloé · Kit de trabajo')).toBeInTheDocument();
		expect(within(row).getByText('***4567')).toBeInTheDocument();
	});

	test('cambiar celular pide el número nuevo', async () => {
		const user = userEvent.setup();
		render(<OfficersPage />);
		await user.click(await screen.findByRole('button', { name: 'Cambiar celular de Carlos Rentería' }));
		expect(screen.getByRole('heading', { name: 'Cambiar celular de Carlos Rentería' })).toBeInTheDocument();
		await user.type(screen.getByLabelText('Celular nuevo'), '315');
		await user.click(screen.getByRole('button', { name: 'Guardar celular' }));
		expect(screen.getByText('Escribe un celular de 10 dígitos que empiece por 3')).toBeInTheDocument();

		await user.clear(screen.getByLabelText('Celular nuevo'));
		await user.type(screen.getByLabelText('Celular nuevo'), '3157778899');
		await user.click(screen.getByRole('button', { name: 'Guardar celular' }));
		expect(screen.getByRole('status')).toHaveTextContent('Cambiaste el celular de Carlos Rentería.');
		expect(screen.getByRole('heading', { name: 'Crear funcionario' })).toBeInTheDocument();
		const row = screen.getByRole('rowheader', { name: 'Carlos Rentería' }).closest('tr')!;
		expect(within(row).getByText('***8899')).toBeInTheDocument();
	});
});

describe('A6 · alertas de la entidad', () => {
	test('abre la primera alerta abierta y no muestra las de solo veeduría', async () => {
		render(<EntityAlertsPage />);
		const table = await screen.findByRole('table', { name: 'Alertas de tu entidad' });
		expect(within(table).getAllByRole('row')).toHaveLength(6);
		expect(within(table).queryByText('E-91B0')).not.toBeInTheDocument();
		expect(screen.getByText('Abiertas').previousSibling).toHaveTextContent('2');
		expect(screen.getByRole('heading', { name: 'Pago no reconocido' })).toBeInTheDocument();
		expect(within(table).getByRole('link', { name: 'Falta regla: Kit de trabajo × Dinero' })).toHaveAttribute(
			'href',
			'/panel/entidad/compatibilidad?recibio=kit&recibir=dinero',
		);
	});

	test('responder exige texto y pasa la alerta a respondida', async () => {
		const user = userEvent.setup();
		render(<EntityAlertsPage />);
		await user.click(await screen.findByRole('button', { name: 'Enviar respuesta' }));
		expect(screen.getByText('Escribe tu respuesta (mínimo 10 caracteres)')).toBeInTheDocument();
		expect(getAlert('P-7C11')!.status).toBe('open');

		await user.type(screen.getByLabelText('Tu respuesta'), 'Revisamos la billetera y reenviamos el pago');
		await user.click(screen.getByRole('button', { name: 'Enviar respuesta' }));

		expect(screen.getByRole('status')).toHaveTextContent('Enviaste la respuesta a P-7C11.');
		expect(screen.getByText('“Revisamos la billetera y reenviamos el pago”')).toBeInTheDocument();
		expect(screen.getByText('La veeduría la está revisando.')).toBeInTheDocument();
		expect(screen.getByText('Abiertas').previousSibling).toHaveTextContent('1');
		expect(getAlert('P-7C11')!.status).toBe('answered');
	});

	test('una alerta ya respondida muestra la respuesta y no deja editarla', async () => {
		const user = userEvent.setup();
		render(<EntityAlertsPage />);
		await user.click(await screen.findByRole('button', { name: 'Ver alerta E-7F3A' }));
		expect(screen.getByRole('heading', { name: 'Entrega no reconocida' })).toBeInTheDocument();
		expect(screen.getByText('“El funcionario dice que entregó; revisaremos la foto del punto.”')).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Enviar respuesta' })).not.toBeInTheDocument();
	});
});
