import { describe, expect, test } from 'vitest';
import { screenFromPath, screenIds, screenPath, screenSlugs } from './screens';

describe('rutas de las pantallas del funcionario', () => {
	test('cada pantalla tiene una ruta legible bajo /app/', () => {
		expect(screenPath('F01')).toBe('/app/ingreso/');
		expect(screenPath('F02b')).toBe('/app/ingreso/codigo-incorrecto/');
		expect(screenPath('F06')).toBe('/app/jornada/');
		expect(screenPath('F09b')).toBe('/app/resultado/amarillo-motivo/');
		expect(screenPath('F14b')).toBe('/app/entrega/comerciante-bloqueado/');
	});

	test('no hay dos pantallas con la misma ruta', () => {
		const slugs = Object.values(screenSlugs);
		expect(new Set(slugs).size).toBe(screenIds.length);
	});

	test('las rutas solo usan minúsculas sin tildes, números, guiones y barras', () => {
		for (const slug of Object.values(screenSlugs)) expect(slug).toMatch(/^[a-z0-9-]+(\/[a-z0-9-]+)*$/);
	});

	test('cada ruta lleva de vuelta a su pantalla', () => {
		for (const id of screenIds) expect(screenFromPath(screenPath(id))).toBe(id);
	});

	test('acepta la ruta sin barra final', () => {
		expect(screenFromPath('/app/resultado/rojo')).toBe('F10');
	});

	test('/app/ y las rutas desconocidas no tienen pantalla', () => {
		expect(screenFromPath('/app/')).toBeNull();
		expect(screenFromPath('/app')).toBeNull();
		expect(screenFromPath('/app/F01/')).toBeNull();
		expect(screenFromPath('/app/no-existe/')).toBeNull();
		expect(screenFromPath('/panel/ingreso/')).toBeNull();
	});
});
