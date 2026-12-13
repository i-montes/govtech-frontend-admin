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

export function isScreenId(value: string): value is ScreenId {
	return (screenIds as ReadonlyArray<string>).includes(value);
}

/** Pantallas que no exigen sesión iniciada. */
export const publicScreens: ReadonlyArray<ScreenId> = ['F01', 'F02', 'F02b', 'F02c', 'F03'];

/** Pantallas que dependen de la persona consultada en F07. */
export const lookupScreens: ReadonlyArray<ScreenId> = ['F08', 'F09', 'F09b', 'F10', 'F11', 'F12', 'F14', 'F14b', 'F15', 'F16'];
