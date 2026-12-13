/** Pantallas de la app del funcionario, con el código de design-handoff/design/SCREENS.md. */
export const screenIds = [
	'F01',
	'F02',
	'F02b',
	'F02c',
	/** No está en el diseño: celular pendiente de aprobación (API `202 pendiente_aprobacion`). */
	'F03',
	'F04',
	'F04b',
	'F04c',
	'F05',
	'F06',
	'F07',
	'F08',
	'F09',
	'F09b',
	'F10',
	'F11',
	'F12',
	'F13',
	'F14',
	'F14b',
	'F15',
	'F16',
	'F17',
	'F18',
	'F19',
] as const;

export type ScreenId = (typeof screenIds)[number];

/** Pantallas que no exigen sesión iniciada. */
export const publicScreens: ReadonlyArray<ScreenId> = ['F01', 'F02', 'F02b', 'F02c', 'F03'];

/** Pantallas que dependen de la persona consultada en F07. */
export const lookupScreens: ReadonlyArray<ScreenId> = ['F08', 'F09', 'F09b', 'F10', 'F11', 'F12', 'F14', 'F14b', 'F15', 'F16'];

/** Base de las rutas de la app del funcionario. */
export const appBasePath = '/app';

/**
 * Ruta legible de cada pantalla, debajo de `/app/`. Palabras en español, sin tildes,
 * agrupadas por etapa del flujo (ingreso, pin, resultado, entrega).
 */
export const screenSlugs: Record<ScreenId, string> = {
	F01: 'ingreso',
	F02: 'ingreso/codigo',
	F02b: 'ingreso/codigo-incorrecto',
	F02c: 'ingreso/espera',
	F03: 'ingreso/celular-pendiente',
	F04: 'pin/crear',
	F04b: 'pin/desbloquear',
	F04c: 'pin/bloqueado',
	F05: 'descarga',
	F06: 'jornada',
	F07: 'buscar',
	F08: 'resultado/verde',
	F09: 'resultado/amarillo',
	F09b: 'resultado/amarillo-motivo',
	F10: 'resultado/rojo',
	F11: 'reportar-error',
	F12: 'prerregistro',
	F13: 'prerregistro/listo',
	F14: 'entrega/verificar',
	F14b: 'entrega/comerciante-bloqueado',
	F15: 'entrega/sin-senal',
	F16: 'entrega/registrar',
	F17: 'entrega/comprobante',
	F18: 'pendientes',
	F19: 'terminar-jornada',
};

/** URL de una pantalla, con barra final como la sirve Cloudflare (`/app/jornada/`). */
export function screenPath(id: ScreenId): string {
	return `${appBasePath}/${screenSlugs[id]}/`;
}

/** Pantalla de una URL de la app. `/app/` y las rutas desconocidas no tienen pantalla. */
export function screenFromPath(pathname: string): ScreenId | null {
	const prefix = `${appBasePath}/`;
	if (!pathname.startsWith(prefix)) return null;
	const slug = pathname.slice(prefix.length).replace(/\/+$/, '');
	const match = screenIds.find((id) => screenSlugs[id] === slug);
	return match ?? null;
}
