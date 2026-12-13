import { describe, expect, test } from 'vitest';
import { demoLookups } from '@/mocks/operator-api';
import { clockLabel, evaluate, findEntryKey, getWorkday, loadWorkday, shortDate } from './data';
import { listKey } from './list-key';

describe('formatos', () => {
	test.each([
		['2026-12-05', '5 dic'],
		['2026-01-31', '31 ene'],
	])('fecha %s se muestra como %s', (iso, text) => {
		expect(shortDate(iso)).toBe(text);
	});

	test.each([
		['16:00', '4:00 p. m.'],
		['12:30', '12:30 p. m.'],
		['00:05', '12:05 a. m.'],
		['08:00', '8:00 a. m.'],
	])('hora %s se muestra como %s', (time, text) => {
		expect(clockLabel(time)).toBe(text);
	});
});

describe('clave de la lista', () => {
	test('es estable y cambia con el tipo, el número o la lista', async () => {
		const key = await listKey('lista', 'CC', '123');
		expect(key).toMatch(/^[0-9a-f]{64}$/);
		expect(await listKey('lista', 'CC', '123')).toBe(key);
		expect(await listKey('lista', 'PPT', '123')).not.toBe(key);
		expect(await listKey('lista', 'CC', '124')).not.toBe(key);
		expect(await listKey('otra', 'CC', '123')).not.toBe(key);
	});
});

describe('jornada descargada', () => {
	test('trae el punto, el apoyo, los topes y una lista solo enmascarada', async () => {
		const workday = await loadWorkday();
		expect(workday).toMatchObject({
			point: { name: 'Punto Centro', entity: 'Alcaldía de Cali', city: 'Cali' },
			support: { id: 'mercado', name: 'Mercado' },
			endsAt: '4:00 p. m.',
			yellowCap: 3,
			compatibilityVersion: 3,
		});
		const serialized = JSON.stringify([...workday.entries.values()]);
		expect(serialized).not.toContain('1012344567');
		expect(serialized).not.toContain('María');
		expect(await loadWorkday()).toBe(getWorkday());
	});

	test.each([
		['green', 'ok'],
		['yellowCompat', 'warn'],
		['yellowIdentity', 'warn'],
		['red', 'stop'],
		['unknown', 'none'],
	] as const)('el documento de la demo %s da %s', async (name, status) => {
		await loadWorkday();
		const key = await findEntryKey(demoLookups[name]);
		expect(evaluate(key).result.status).toBe(status);
	});
});
