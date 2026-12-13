import { beforeEach, describe, expect, test } from 'vitest';

import {
	decideDuplicate,
	getReviewable,
	isListFile,
	loadList,
	pendingReviews,
	publishList,
	stats,
	uploadList,
} from './list';

describe('lista de la entidad', () => {
	beforeEach(() => sessionStorage.clear());

	test('arranca con el censo cargado, sin decisiones ni publicar', () => {
		const state = loadList(new Date(2026, 11, 12, 15));
		expect(state.file.name).toBe('censo_comerciantes_cali.xlsx');
		expect(new Date(state.file.uploadedAt).getHours()).toBe(10);
		expect(state.publishedAt).toBeNull();
		expect(pendingReviews(state)).toBe(3);
		expect(stats()).toEqual({ valid: 1284, duplicates: 4, inconsistencies: 37, withoutCensus: 52 });
	});

	test('acepta Excel o CSV y nada más', () => {
		expect(isListFile('censo.XLSX')).toBe(true);
		expect(isListFile('censo.xls')).toBe(true);
		expect(isListFile('censo.csv')).toBe(true);
		expect(isListFile('censo.pdf')).toBe(false);
		expect(() => uploadList('censo.pdf')).toThrow('Formato no admitido');
	});

	test('solo los de certeza media se revisan; el de certeza alta ya está unificado', () => {
		expect(getReviewable('RX-3P9A')?.percent).toBe(61);
		expect(getReviewable('RX-7K2F')).toBeNull();
		expect(getReviewable('RX-0000')).toBeNull();
		expect(() => decideDuplicate('RX-7K2F', 'merge', 'Mismo documento')).toThrow();
	});

	test('no se publica con duplicados por revisar; al decidirlos sí', () => {
		expect(() => publishList()).toThrow('Quedan duplicados por revisar');
		decideDuplicate('RX-3P9A', 'distinct', 'Familiares que comparten celular');
		decideDuplicate('RX-8M1C', 'merge', 'Es la misma persona');
		expect(pendingReviews(loadList())).toBe(1);
		decideDuplicate('RX-5T2B', 'distinct', 'Celular de la asociación');

		const published = publishList(new Date('2026-12-12T16:00:00.000Z'));
		expect(published.publishedAt).toBe('2026-12-12T16:00:00.000Z');
		expect(published.decisions['RX-8M1C']).toEqual({ decision: 'merge', reason: 'Es la misma persona' });
	});

	test('un archivo nuevo empieza de cero', () => {
		decideDuplicate('RX-3P9A', 'distinct', 'Familiares que comparten celular');
		const state = uploadList('censo_diciembre.csv', new Date('2026-12-13T09:00:00.000Z'));

		expect(state).toEqual({
			file: { name: 'censo_diciembre.csv', uploadedAt: '2026-12-13T09:00:00.000Z' },
			decisions: {},
			publishedAt: null,
		});
	});
});
