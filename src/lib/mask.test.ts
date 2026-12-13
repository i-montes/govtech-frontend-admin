import { describe, expect, test } from 'vitest';
import { maskDocument, maskName, maskPhone } from './mask';

describe('enmascarado de datos personales', () => {
	test('documento: solo los 4 últimos dígitos', () => {
		expect(maskDocument('1012344567')).toBe('···· 4567');
		expect(maskDocument('52.880.921')).toBe('···· 0921');
	});

	test('celular con estrellas o con puntos', () => {
		expect(maskPhone('3104564521')).toBe('***4521');
		expect(maskPhone('310 456 4521', 'dots')).toBe('··· 4521');
	});

	test('nombre: 3 letras del primero e inicial del último', () => {
		expect(maskName('María López')).toBe('Mar** L***');
		expect(maskName('  Marta  Inés   Lozano ')).toBe('Mar** L***');
		expect(maskName('Ana')).toBe('Ana**');
	});
});
