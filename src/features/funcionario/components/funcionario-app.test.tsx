import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { demoDocuments } from '@/mocks/workday';
import { operatorHandlers, type OperatorBackend } from '@/test/operator-handlers';
import { API_URL, server } from '@/test/server';

type User = ReturnType<typeof userEvent.setup>;

// auth.ts guarda el token y el simulador del servidor (intentos, límite por minuto) a nivel de módulo:
// cada prueba importa módulos nuevos para no compartir ese estado (AGENTS.md §9).
let useFuncionarioStore: typeof import('../store').useFuncionarioStore;
let FuncionarioApp: typeof import('./funcionario-app').FuncionarioApp;
/** Lo que recibió el backend simulado de /operador/sesion en la prueba. */
let backend: OperatorBackend;

beforeEach(async () => {
	backend = { requests: [] };
	server.use(...operatorHandlers(backend));
	vi.resetModules();
	({ useFuncionarioStore } = await import('../store'));
	({ FuncionarioApp } = await import('./funcionario-app'));
});

/** Abre la app en una pantalla y espera a que descargue la jornada y la muestre. */
async function openAt(path: string) {
	window.history.replaceState(null, '', path);
	const view = render(<FuncionarioApp />);
	await waitFor(() => expect(view.container).not.toBeEmptyDOMElement());
	return view;
}

async function fillLogin(user: User, documentNumber = '52880921') {
	await user.type(screen.getByLabelText('Número de documento'), documentNumber);
	await user.type(screen.getByLabelText('Fecha de expedición'), '2011-07-20');
	await user.click(screen.getByRole('button', { name: 'Enviar código' }));
}

async function enterCode(user: User, code: string) {
	await user.type(screen.getByLabelText('Código de 4 dígitos'), code);
	await user.click(screen.getByRole('button', { name: 'Verificar' }));
}

describe('inicio de sesión del funcionario', () => {
	test('valida el documento y la fecha antes de pedir el código', async () => {
		const user = userEvent.setup();
		await openAt('/app/ingreso/');

		await user.click(screen.getByRole('button', { name: 'Enviar código' }));

		expect(await screen.findByText('Solo números, entre 3 y 20 dígitos')).toBeInTheDocument();
		expect(screen.getByText('Elige la fecha de expedición')).toBeInTheDocument();
		expect(screen.getByLabelText('Fecha de expedición')).toHaveAttribute('type', 'date');
		expect(window.location.pathname).toBe('/app/ingreso/');
	});

	test('debajo del ingreso lleva al panel de administración', async () => {
		await openAt('/app/ingreso/');

		expect(screen.getByRole('link', { name: 'Iniciar sesión como administrador' })).toHaveAttribute('href', '/panel/ingreso/');
	});

	test('el pasaporte acepta letras', async () => {
		const user = userEvent.setup();
		await openAt('/app/ingreso/');

		await user.click(screen.getByRole('radio', { name: 'Pasaporte' }));
		await fillLogin(user, 'AB12345');

		expect(await screen.findByRole('heading', { name: 'Ingresa el código' })).toBeInTheDocument();
		expect(useFuncionarioStore.getState().login).toMatchObject({ documentType: 'PA', documentNumber: 'AB12345' });
	});

	test('con el código 1234 llega a la jornada, y el PIN la desbloquea', async () => {
		const user = userEvent.setup();
		await openAt('/app/ingreso/');

		await fillLogin(user);
		await screen.findByRole('heading', { name: 'Ingresa el código' });
		expect(screen.getByText('Lo enviamos al celular ***4521')).toBeInTheDocument();
		expect(screen.getByText('Por WhatsApp')).toBeInTheDocument();
		expect(window.location.pathname).toBe('/app/ingreso/codigo/');

		await enterCode(user, '9999');
		expect(await screen.findByText('Datos incorrectos')).toBeInTheDocument();
		expect(window.location.pathname).toBe('/app/ingreso/codigo-incorrecto/');

		await enterCode(user, '1234');
		await screen.findByRole('heading', { name: 'Crea tu PIN' });

		await user.type(screen.getByLabelText('PIN de 4 dígitos'), '4321');
		await user.type(screen.getByLabelText('Confirma el PIN'), '4322');
		expect(screen.getByText('Los PIN no coinciden')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Guardar PIN' })).toBeDisabled();

		await user.clear(screen.getByLabelText('Confirma el PIN'));
		await user.type(screen.getByLabelText('Confirma el PIN'), '4321');
		await user.click(screen.getByRole('button', { name: 'Guardar PIN' }));

		await screen.findByRole('heading', { name: 'Preparando tu jornada' });
		const start = screen.getByRole('button', { name: 'Empezar jornada' });
		expect(start).toBeDisabled();
		await vi.waitFor(() => expect(start).toBeEnabled(), { timeout: 4000 });
		await user.click(start);

		expect(await screen.findByRole('heading', { name: /Hoy entregas/ })).toBeInTheDocument();
		expect(window.location.pathname).toBe('/app/jornada/');

		await user.click(screen.getByRole('button', { name: 'Bloquear app' }));
		await screen.findByRole('heading', { name: 'Ingresa tu PIN' });

		await user.type(screen.getByLabelText('PIN de 4 dígitos'), '1111');
		await user.click(screen.getByRole('button', { name: 'Desbloquear' }));
		expect(await screen.findByText('Intento 2 de 3')).toBeInTheDocument();

		await user.type(screen.getByLabelText('PIN de 4 dígitos'), '4321');
		await user.click(screen.getByRole('button', { name: 'Desbloquear' }));
		expect(await screen.findByRole('heading', { name: /Hoy entregas/ })).toBeInTheDocument();
	}, 15_000);

	test('al tercer código errado el código muere: vuelve a F01 con aviso y sus datos', async () => {
		const user = userEvent.setup();
		await openAt('/app/ingreso/');
		await fillLogin(user);
		await screen.findByRole('heading', { name: 'Ingresa el código' });

		await enterCode(user, '1111');
		await screen.findByText('Datos incorrectos');
		await enterCode(user, '2222');
		expect(await screen.findByText(/Intento 3 de 3\. Por seguridad no decimos cuál dato falló/)).toBeInTheDocument();
		await enterCode(user, '3333');

		expect(await screen.findByText('El código ya no sirve. Revisa tus datos y pide uno nuevo.')).toBeInTheDocument();
		expect(window.location.pathname).toBe('/app/ingreso/');
		expect(screen.getByLabelText('Número de documento')).toHaveValue('52880921');

		// Pedir uno nuevo funciona de inmediato: no hay bloqueo por códigos errados.
		await user.click(screen.getByRole('button', { name: 'Enviar código' }));
		expect(await screen.findByRole('heading', { name: 'Ingresa el código' })).toBeInTheDocument();
	});

	test('con más de 5 intentos por minuto hace esperar en F02c', async () => {
		const user = userEvent.setup();
		await openAt('/app/ingreso/');
		await fillLogin(user);
		await screen.findByRole('heading', { name: 'Ingresa el código' });

		await enterCode(user, '1111');
		await screen.findByText('Datos incorrectos');
		await enterCode(user, '2222');
		await screen.findByText(/Intento 3 de 3/);
		await enterCode(user, '3333');
		await screen.findByText('El código ya no sirve. Revisa tus datos y pide uno nuevo.');

		// Sexta llamada del minuto (1 pedido + 3 verificaciones + este pedido = 5, el siguiente excede).
		await user.click(screen.getByRole('button', { name: 'Enviar código' }));
		await screen.findByRole('heading', { name: 'Ingresa el código' });
		await enterCode(user, '4444');

		expect(await screen.findByText('Demasiados intentos')).toBeInTheDocument();
		expect(window.location.pathname).toBe('/app/ingreso/espera/');
		expect(screen.getByRole('button', { name: 'Volver al inicio' })).toBeDisabled();
		expect(screen.getByRole('timer')).toHaveTextContent(/00:5\d|01:00/);
	});

	test('un celular sin aprobar muestra la espera y permite pedir otro código', async () => {
		const user = userEvent.setup();
		await openAt('/app/ingreso/');
		await fillLogin(user, demoDocuments.pendingDevice);
		await screen.findByRole('heading', { name: 'Ingresa el código' });
		await enterCode(user, '1234');

		expect(await screen.findByText('Este celular espera aprobación')).toBeInTheDocument();
		expect(window.location.pathname).toBe('/app/ingreso/celular-pendiente/');
		expect(useFuncionarioStore.getState().authenticated).toBe(false);

		await user.click(screen.getByRole('button', { name: 'Pedir otro código' }));
		expect(await screen.findByRole('heading', { name: 'Ingresa el código' })).toBeInTheDocument();
	});

	test('envía al backend el documento, la fecha y el id del dispositivo', async () => {
		const user = userEvent.setup();
		await openAt('/app/ingreso/');
		await fillLogin(user);
		await screen.findByRole('heading', { name: 'Ingresa el código' });
		await enterCode(user, '1234');
		await screen.findByLabelText('PIN de 4 dígitos');

		const [codigo, verificar] = backend.requests;
		expect(codigo).toMatchObject({
			path: 'codigo',
			body: { tipo_documento: 'CC', numero: '52880921', fecha_expedicion: '2011-07-20' },
		});
		expect(verificar?.path).toBe('verificar');
		const sentDevice = (verificar?.body as { dispositivo: string }).dispositivo;
		expect(sentDevice).toMatch(/^[A-Za-z0-9_-]{22,64}$/);
		// El mismo id en cada visita: el equipo aprueba ese dispositivo.
		const { getDeviceId } = await import('../auth');
		expect(getDeviceId()).toBe(sentDevice);
	});

	test('sin conexión al pedir el código avisa en F01 y conserva los datos', async () => {
		server.use(http.post(`${API_URL}/operador/sesion/codigo`, () => HttpResponse.error()));
		const user = userEvent.setup();
		await openAt('/app/ingreso/');
		await fillLogin(user);

		expect(await screen.findByText('No pudimos pedir el código. Revisa la señal e intenta de nuevo.')).toBeInTheDocument();
		expect(window.location.pathname).toBe('/app/ingreso/');
		expect(screen.getByLabelText('Número de documento')).toHaveValue('52880921');
		expect(screen.getByRole('button', { name: 'Enviar código' })).toBeEnabled();
	});

	test('sin conexión al verificar avisa y deja reintentar sin gastar intentos', async () => {
		const user = userEvent.setup();
		await openAt('/app/ingreso/');
		await fillLogin(user);
		await screen.findByRole('heading', { name: 'Ingresa el código' });

		server.use(http.post(`${API_URL}/operador/sesion/verificar`, () => HttpResponse.error(), { once: true }));
		await enterCode(user, '1234');
		expect(await screen.findByText('No pudimos verificar el código. Revisa la señal e intenta de nuevo.')).toBeInTheDocument();
		expect(screen.queryByText('Datos incorrectos')).not.toBeInTheDocument();
		expect(useFuncionarioStore.getState().attemptsLeft).toBe(3);

		await user.click(screen.getByRole('button', { name: 'Verificar' }));
		expect(await screen.findByLabelText('PIN de 4 dígitos')).toBeInTheDocument();
	});

	test('sin sesión no deja ver pantallas internas', async () => {
		await openAt('/app/ingreso/');
		act(() => useFuncionarioStore.getState().navigate('F06'));

		expect(useFuncionarioStore.getState().screen).toBe('F01');
		expect(screen.getByRole('button', { name: 'Enviar código' })).toBeInTheDocument();
	});
});

describe('bloqueo automático', () => {
	test('se bloquea a los 3 minutos sin uso', async () => {
		await openAt('/app/jornada/');
		vi.useFakeTimers();
		try {
			// El temporizador de inactividad se arma de nuevo al tocar la pantalla; aquí se arma con el reloj falso.
			act(() => {
				window.dispatchEvent(new Event('keydown'));
			});
			expect(screen.getByRole('heading', { name: /Hoy entregas/ })).toBeInTheDocument();

			act(() => vi.advanceTimersByTime(3 * 60 * 1000 - 1000));
			expect(useFuncionarioStore.getState().screen).toBe('F06');

			act(() => vi.advanceTimersByTime(1000));
			expect(screen.getByRole('heading', { name: 'Ingresa tu PIN' })).toBeInTheDocument();
		} finally {
			vi.useRealTimers();
		}
	});

	test('se bloquea al salir de la app', async () => {
		await openAt('/app/jornada/');
		const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');

		act(() => {
			document.dispatchEvent(new Event('visibilitychange'));
		});

		expect(screen.getByRole('heading', { name: 'Ingresa tu PIN' })).toBeInTheDocument();
		visibility.mockRestore();
	});
});

describe('semáforo', () => {
	async function search(user: User, documentNumber: string) {
		await openAt('/app/buscar/');
		await user.type(screen.getByLabelText('Número de documento'), documentNumber);
		await user.click(screen.getByRole('button', { name: 'Consultar' }));
	}

	test('valida el documento antes de consultar', async () => {
		const user = userEvent.setup();
		await openAt('/app/buscar/');
		await user.click(screen.getByRole('button', { name: 'Consultar' }));

		expect(await screen.findByText('Solo números, entre 3 y 20 dígitos')).toBeInTheDocument();
		expect(window.location.pathname).toBe('/app/buscar/');
	});

	test('verde muestra los datos enmascarados y lo que ya recibió', async () => {
		const user = userEvent.setup();
		await search(user, '1012344567');

		expect(await screen.findByText('No tiene apoyos incompatibles')).toBeInTheDocument();
		expect(window.location.pathname).toBe('/app/resultado/verde/');
		expect(screen.getByText('Cédula ···· 4567')).toBeInTheDocument();
		expect(screen.getByText('Mar** L***')).toBeInTheDocument();
		expect(screen.getByText('Kit escolar · Privado')).toBeInTheDocument();
		expect(screen.getByText('5 dic')).toBeInTheDocument();
		expect(screen.queryByText('1012344567')).not.toBeInTheDocument();
	});

	test('amarillo sin regla: exige motivo, y "Otro" exige escribirlo', async () => {
		const user = userEvent.setup();
		await search(user, '52880921');

		expect(
			await screen.findByText(
				'Ya recibió un Kit de trabajo (Privado, 5 dic) y no hay una regla que diga si es compatible con un Mercado.',
			),
		).toBeInTheDocument();
		const deliver = screen.getByRole('button', { name: 'Entregar con alerta' });
		expect(deliver).toBeDisabled();

		await user.click(screen.getByRole('radio', { name: 'Otro (escribir)' }));
		expect(deliver).toBeDisabled();
		await user.type(screen.getByLabelText('Escribe el motivo'), 'No');
		expect(deliver).toBeDisabled();
		await user.type(screen.getByLabelText('Escribe el motivo'), ' trae cédula');
		expect(deliver).toBeEnabled();

		await user.click(screen.getByRole('radio', { name: 'Revisé el documento original y coincide' }));
		expect(screen.queryByLabelText('Escribe el motivo')).not.toBeInTheDocument();
		expect(deliver).toBeEnabled();
	});

	test('amarillo por identidad explica la duda de Temis', async () => {
		const user = userEvent.setup();
		await search(user, '1144031290');

		expect(
			await screen.findByText('Temis no está segura de la identidad: el nombre y el celular se parecen a otro registro.'),
		).toBeInTheDocument();
	});

	test('con el tope de amarillos no deja entregar', async () => {
		const user = userEvent.setup();
		await search(user, '52880921');
		await screen.findByText('Revisa antes de entregar');
		act(() => useFuncionarioStore.setState({ yellowUsed: 3 }));

		await user.click(screen.getByRole('radio', { name: 'Revisé el documento original y coincide' }));

		expect(screen.getByRole('button', { name: 'Entregar con alerta' })).toBeDisabled();
		expect(screen.getByText('Llegaste al tope de amarillos de hoy')).toBeInTheDocument();
	});

	test('rojo no se entrega y vuelve a la jornada', async () => {
		const user = userEvent.setup();
		await search(user, '1130443310');

		expect(await screen.findByText('Ya tiene un apoyo incompatible')).toBeInTheDocument();
		expect(screen.getByText('No se entrega')).toBeInTheDocument();
		expect(screen.getByText('Mercado · Alcaldía de Cali')).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: /Entregar/ })).not.toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'No entregar' }));
		expect(await screen.findByRole('heading', { name: /Hoy entregas/ })).toBeInTheDocument();
	});

	test('el mismo número con otro tipo de documento no es la misma persona', async () => {
		const user = userEvent.setup();
		await openAt('/app/buscar/');
		await user.click(screen.getByRole('radio', { name: 'PPT' }));
		await user.type(screen.getByLabelText('Número de documento'), '1130443310');
		await user.click(screen.getByRole('button', { name: 'Consultar' }));

		expect(await screen.findByRole('heading', { name: 'No está en ninguna lista' })).toBeInTheDocument();
	});

	test('sin historial: valida el prerregistro, rechaza un código errado y lo completa', async () => {
		const user = userEvent.setup();
		await search(user, '98765432');
		await screen.findByRole('heading', { name: 'No está en ninguna lista' });

		await user.click(screen.getByRole('button', { name: 'Prerregistrar' }));
		expect(await screen.findByText('Necesitamos su autorización para guardar los datos')).toBeInTheDocument();
		expect(screen.getByText('Celular de 10 dígitos que empieza por 3')).toBeInTheDocument();
		expect(screen.getByText('Elige la comuna o zona')).toBeInTheDocument();
		expect(screen.getByText('Escribe el código de 4 dígitos')).toBeInTheDocument();

		await user.click(screen.getByRole('checkbox', { name: 'Autoriza el uso de sus datos (Ley 1581)' }));
		await user.type(screen.getByLabelText('Celular del comerciante'), '300 123 4567');
		await user.selectOptions(screen.getByLabelText('Comuna o zona'), 'Comuna 3');
		await user.type(screen.getByLabelText('Código que le llegó'), '1111');
		await user.click(screen.getByRole('button', { name: 'Prerregistrar' }));
		expect(await screen.findByText('El código no coincide. Pídele que revise el SMS.')).toBeInTheDocument();

		await user.clear(screen.getByLabelText('Código que le llegó'));
		await user.type(screen.getByLabelText('Código que le llegó'), '2580');
		await user.click(screen.getByRole('button', { name: 'Prerregistrar' }));
		expect(await screen.findByRole('heading', { name: 'Quedó prerregistrado' })).toBeInTheDocument();
		expect(screen.getByText('Lista de prioridad de Cali')).toBeInTheDocument();
	});

	test('sin persona consultada, una pantalla de resultado vuelve a buscar', async () => {
		await openAt('/app/jornada/');
		act(() => useFuncionarioStore.getState().navigate('F10'));

		expect(await screen.findByRole('button', { name: 'Consultar' })).toBeInTheDocument();
		expect(useFuncionarioStore.getState().screen).toBe('F07');
	});
});

describe('verificar, registrar y comprobante', () => {
	async function searchFromWorkday(user: User, documentNumber: string) {
		await user.click(screen.getByRole('button', { name: /Nueva entrega/ }));
		await user.type(await screen.findByLabelText('Número de documento'), documentNumber);
		await user.click(screen.getByRole('button', { name: 'Consultar' }));
	}

	async function verifyMerchant(user: User, code: string) {
		await user.type(screen.getByLabelText('Código que dicta el comerciante'), code);
		await user.click(screen.getByRole('button', { name: 'Verificar' }));
	}

	test('entrega en verde de punta a punta; la misma persona luego sale en rojo', async () => {
		const user = userEvent.setup();
		await openAt('/app/jornada/');
		await searchFromWorkday(user, '1012344567');
		await user.click(await screen.findByRole('button', { name: 'Continuar' }));

		expect(await screen.findByRole('heading', { name: 'Verificar identidad' })).toBeInTheDocument();
		expect(screen.getByText('Cédula ···· 4567 · Mar** L***')).toBeInTheDocument();
		expect(screen.getByText('Celular de la lista ··· 4521')).toBeInTheDocument();

		await user.type(screen.getByLabelText('Código que dicta el comerciante'), '2580');
		expect(screen.getByRole('button', { name: 'Verificar' })).toBeDisabled();
		await user.click(screen.getByRole('checkbox', { name: 'Revisé el documento físico y coincide' }));
		await user.click(screen.getByRole('button', { name: 'Verificar' }));

		expect(await screen.findByRole('heading', { name: 'Registrar entrega' })).toBeInTheDocument();
		expect(screen.getByText('···· 4567 · Mar** L***')).toBeInTheDocument();
		expect(screen.getByText('Código verificado')).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Registrar entrega' }));

		expect(await screen.findByRole('heading', { name: 'Entrega registrada' })).toBeInTheDocument();
		expect(screen.getByText(/^Comprobante E-[0-9A-F]{4}$/)).toBeInTheDocument();
		expect(screen.getByText('Enviado por SMS al celular ··· 4521')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Volver a la jornada' }));
		expect(await screen.findByText('Entregas hoy')).toBeInTheDocument();
		expect(screen.getByText('01')).toBeInTheDocument();

		await searchFromWorkday(user, '1012344567');
		expect(await screen.findByText('Ya tiene un apoyo incompatible')).toBeInTheDocument();
	}, 15_000);

	test('tres códigos errados bloquean a ese comerciante 2 horas', async () => {
		const user = userEvent.setup();
		await openAt('/app/entrega/verificar/');
		await user.click(screen.getByRole('checkbox', { name: 'Revisé el documento físico y coincide' }));

		await verifyMerchant(user, '1111');
		expect(await screen.findByText(/Código incorrecto\. Intento 2 de 3/)).toBeInTheDocument();
		expect(screen.getByLabelText('Código que dicta el comerciante')).toHaveAttribute('aria-invalid', 'true');
		await verifyMerchant(user, '2222');
		await screen.findByText(/Intento 3 de 3/);
		await verifyMerchant(user, '3333');

		expect(await screen.findByText('Comerciante bloqueado por 2 horas')).toBeInTheDocument();
		expect(screen.getByRole('timer')).toHaveTextContent(/1:59:5\d|2:00:00/);
		expect(screen.getByText(/actualizarlo por el WhatsApp de Verídia/)).toBeInTheDocument();

		// Volver a F14 con el mismo comerciante lleva otra vez al bloqueo.
		act(() => useFuncionarioStore.getState().navigate('F14'));
		expect(await screen.findByText('Comerciante bloqueado por 2 horas')).toBeInTheDocument();
	});

	test('una entrega en amarillo cuenta para el tope del día', async () => {
		const user = userEvent.setup();
		await openAt('/app/jornada/');
		const before = useFuncionarioStore.getState().yellowUsed;
		await searchFromWorkday(user, '52880921');
		await user.click(await screen.findByRole('radio', { name: 'Mostró el comprobante y es otro tipo de apoyo' }));
		await user.click(screen.getByRole('button', { name: 'Entregar con alerta' }));

		await screen.findByRole('heading', { name: 'Verificar identidad' });
		await user.click(screen.getByRole('checkbox', { name: 'Revisé el documento físico y coincide' }));
		await verifyMerchant(user, '2580');
		await user.click(await screen.findByRole('button', { name: 'Registrar entrega' }));

		await screen.findByRole('heading', { name: 'Entrega registrada' });
		expect(useFuncionarioStore.getState().yellowUsed).toBe(before + 1);
	}, 15_000);

	test('no se llega a registrar sin verificar el código', async () => {
		await openAt('/app/entrega/verificar/');
		act(() => useFuncionarioStore.getState().navigate('F16'));

		expect(await screen.findByRole('heading', { name: 'Verificar identidad' })).toBeInTheDocument();
		expect(useFuncionarioStore.getState().screen).toBe('F14');
	});
});

describe('reportar un error', () => {
	async function openReportFromRed(user: User) {
		await openAt('/app/buscar/');
		await user.type(screen.getByLabelText('Número de documento'), '1130443310');
		await user.click(screen.getByRole('button', { name: 'Consultar' }));
		await user.click(await screen.findByRole('button', { name: 'Reportar un error' }));
		await screen.findByRole('heading', { name: 'Reportar un error' });
	}

	test('desde el rojo muestra el apoyo que lo causó y exige elegir qué pasó', async () => {
		const user = userEvent.setup();
		await openReportFromRed(user);

		expect(screen.getByText('Cédula ···· 3310 · Mar** L***')).toBeInTheDocument();
		expect(screen.getByText('Ya recibió: Mercado · Alcaldía de Cali · 3 dic')).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Enviar reporte' }));
		expect(await screen.findByText('Elige qué pasó')).toBeInTheDocument();
		expect(window.location.pathname).toBe('/app/reportar-error/');
	});

	test('"Otro motivo" pide la nota; enviado vuelve a la jornada con el aviso, una sola vez', async () => {
		const user = userEvent.setup();
		await openReportFromRed(user);

		await user.click(screen.getByRole('radio', { name: 'Otro motivo' }));
		await user.click(screen.getByRole('button', { name: 'Enviar reporte' }));
		expect(await screen.findByText('Cuéntanos el motivo en pocas palabras')).toBeInTheDocument();

		await user.type(screen.getByLabelText('Nota'), 'El nombre no coincide con la cédula');
		await user.click(screen.getByRole('button', { name: 'Enviar reporte' }));

		expect(await screen.findByText('Reporte enviado. Se abrió un caso para el admin y la veeduría.')).toBeInTheDocument();
		expect(window.location.pathname).toBe('/app/jornada/');

		await user.click(screen.getByRole('button', { name: /Nueva entrega/ }));
		await user.click(await screen.findByRole('button', { name: 'Jornada' }));
		await screen.findByRole('heading', { name: /Hoy entregas/ });
		expect(screen.queryByText('Reporte enviado. Se abrió un caso para el admin y la veeduría.')).not.toBeInTheDocument();
	});

	test('con un motivo de la lista la nota es opcional', async () => {
		const user = userEvent.setup();
		await openReportFromRed(user);

		await user.click(screen.getByRole('radio', { name: 'Dice que no recibió ese apoyo' }));
		expect(screen.getByLabelText('Nota (opcional)')).toBeInTheDocument();
		await user.click(screen.getByRole('button', { name: 'Enviar reporte' }));

		expect(await screen.findByText('Reporte enviado. Se abrió un caso para el admin y la veeduría.')).toBeInTheDocument();
	});

	test('desde el amarillo también se puede reportar', async () => {
		const user = userEvent.setup();
		await openAt('/app/resultado/amarillo/');
		await user.click(screen.getByRole('button', { name: 'Reportar un error en los datos' }));

		expect(await screen.findByText('Ya recibió: Kit de trabajo · Privado · 5 dic')).toBeInTheDocument();
	});
});

describe('sin señal, pendientes y fin de jornada', () => {
	function setOnline(online: boolean) {
		vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online);
		act(() => {
			window.dispatchEvent(new Event(online ? 'online' : 'offline'));
		});
	}

	function sign() {
		const pad = screen.getByRole('img', { name: /Firma del comerciante/ });
		fireEvent.pointerDown(pad, { clientX: 10, clientY: 10, pointerId: 1 });
		fireEvent.pointerMove(pad, { clientX: 60, clientY: 30, pointerId: 1 });
		fireEvent.pointerUp(pad, { pointerId: 1 });
	}

	test('guarda una entrega sin señal con foto y firma, y queda por enviar', async () => {
		const user = userEvent.setup();
		await openAt('/app/entrega/verificar/');
		await user.click(screen.getByRole('button', { name: 'Sin señal · Entrega sin conexión' }));

		expect(await screen.findByRole('heading', { name: 'Entrega sin señal' })).toBeInTheDocument();
		expect(screen.getByText('Te quedan 10 de 10 entregas sin señal')).toBeInTheDocument();
		const save = screen.getByRole('button', { name: 'Guardar entrega' });
		expect(save).toBeDisabled();

		await user.upload(screen.getByLabelText('Foto con el apoyo'), new File(['foto'], 'apoyo.jpg', { type: 'image/jpeg' }));
		expect(screen.getByText('Foto lista · Cambiar')).toBeInTheDocument();
		expect(save).toBeDisabled();

		sign();
		expect(screen.getByRole('img', { name: 'Firma del comerciante: firmada' })).toBeInTheDocument();
		await user.click(save);

		expect(
			await screen.findByText('Entrega guardada en el celular. Se envía sola cuando vuelva la señal.'),
		).toBeInTheDocument();
		expect(useFuncionarioStore.getState().pending).toHaveLength(1);
		expect(useFuncionarioStore.getState().pending[0]).toMatchObject({ maskedDocument: '···· 4567', state: 'sealed' });
	});

	test('con el tope de 10 entregas sin señal no deja guardar aunque tenga foto y firma', async () => {
		const user = userEvent.setup();
		await openAt('/app/entrega/sin-senal/');
		await user.upload(screen.getByLabelText('Foto con el apoyo'), new File(['foto'], 'apoyo.jpg', { type: 'image/jpeg' }));
		sign();
		expect(screen.getByRole('button', { name: 'Guardar entrega' })).toBeEnabled();

		const sample = useFuncionarioStore.getState().pending[0];
		if (!sample) throw new Error('La demo de F15 trae entregas pendientes');
		act(() => useFuncionarioStore.setState({ pending: Array.from({ length: 10 }, (_, i) => ({ ...sample, receipt: `E-${i}` })) }));

		expect(screen.getByText('Te quedan 0 de 10 entregas sin señal')).toBeInTheDocument();
		expect(screen.getByText('Llegaste al tope: espera a tener señal para seguir')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Guardar entrega' })).toBeDisabled();
	});

	test('pendientes: muestra estados y la alerta; con señal se envían', async () => {
		const user = userEvent.setup();
		await openAt('/app/pendientes/');

		expect(screen.getByText('3 entregas guardadas en el celular')).toBeInTheDocument();
		expect(screen.getByText('Sellada')).toBeInTheDocument();
		expect(screen.getByText('Enviando…')).toBeInTheDocument();
		expect(screen.getByText('Con alerta')).toBeInTheDocument();
		expect(screen.getByText(/Recibió un apoyo incompatible en otro punto/)).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Reintentar envío' }));
		expect(await screen.findByText('No hay entregas por enviar')).toBeInTheDocument();
	});

	test('sin señal no se puede reintentar, y al volver la señal se envían solas', async () => {
		await openAt('/app/pendientes/');
		setOnline(false);

		expect(screen.getByRole('button', { name: 'Reintentar envío' })).toBeDisabled();
		expect(screen.getByText('Se envían solas cuando vuelva la señal')).toBeInTheDocument();
		expect(screen.getByText('Sin conexión')).toBeInTheDocument();

		setOnline(true);
		expect(await screen.findByText('No hay entregas por enviar')).toBeInTheDocument();
	});

	test('sin señal y con pendientes, la jornada no se puede terminar', async () => {
		await openAt('/app/terminar-jornada/');
		setOnline(false);

		expect(screen.getByText('Tienes 3 entregas por enviar')).toBeInTheDocument();
		expect(screen.getByText('No hay señal: la jornada queda abierta y se envían solas cuando la haya.')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Enviar y terminar' })).toBeDisabled();
	});

	test('terminar envía lo pendiente, cierra la sesión y al día siguiente se entra de nuevo', async () => {
		const user = userEvent.setup();
		await openAt('/app/terminar-jornada/');
		const { getSession } = await import('../auth');

		await user.click(screen.getByRole('button', { name: 'Enviar y terminar' }));

		expect(await screen.findByRole('button', { name: 'Enviar código' })).toBeInTheDocument();
		expect(window.location.pathname).toBe('/app/ingreso/');
		expect(useFuncionarioStore.getState()).toMatchObject({ authenticated: false, pending: [], pin: null, sessionStarted: false });
		expect(getSession()).toBeNull();
		// El backend revoca el token de la sesión.
		expect(backend.requests.find((r) => r.path === 'cerrar')?.authorization).toBe('Bearer vso_demo');

		// Entrar otra vez descarga la jornada de nuevo.
		await fillLogin(user);
		await enterCode(user, '1234');
		await user.type(await screen.findByLabelText('PIN de 4 dígitos'), '4321');
		await user.type(screen.getByLabelText('Confirma el PIN'), '4321');
		await user.click(screen.getByRole('button', { name: 'Guardar PIN' }));
		const start = await screen.findByRole('button', { name: 'Empezar jornada' });
		await vi.waitFor(() => expect(start).toBeEnabled(), { timeout: 4000 });
		await user.click(start);
		expect(await screen.findByRole('heading', { name: /Hoy entregas/ })).toBeInTheDocument();
	}, 15_000);
});

describe('rutas legibles', () => {
	test('/app/ abre el ingreso y la dirección muestra su ruta', async () => {
		await openAt('/app/');

		expect(screen.getByRole('button', { name: 'Enviar código' })).toBeInTheDocument();
		expect(window.location.pathname).toBe('/app/ingreso/');
	});

	test('una ruta que no existe abre el ingreso', async () => {
		await openAt('/app/F06/');

		expect(screen.getByRole('button', { name: 'Enviar código' })).toBeInTheDocument();
		expect(window.location.pathname).toBe('/app/ingreso/');
	});

	test('atrás del navegador vuelve a la pantalla anterior con su ruta', async () => {
		const user = userEvent.setup();
		await openAt('/app/buscar/');
		await user.type(screen.getByLabelText('Número de documento'), '1012344567');
		await user.click(screen.getByRole('button', { name: 'Consultar' }));
		expect(await screen.findByText('No tiene apoyos incompatibles')).toBeInTheDocument();
		expect(window.location.pathname).toBe('/app/resultado/verde/');

		act(() => window.history.back());

		expect(await screen.findByRole('button', { name: 'Consultar' })).toBeInTheDocument();
		expect(window.location.pathname).toBe('/app/buscar/');
		expect(useFuncionarioStore.getState().screen).toBe('F07');
	});
});
