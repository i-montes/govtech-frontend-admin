import { afterEach, describe, expect, test, vi } from 'vitest';
import { loginSchema, todayIso } from './schemas';

const valid = { documentType: 'cc', documentNumber: '1098765432', issueDate: '2010-03-15' } as const;

function messages(input: unknown): string[] {
	const result = loginSchema.safeParse(input);
	return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

describe('loginSchema', () => {
	afterEach(() => vi.useRealTimers());

	test('acepta un documento y una fecha válidos', () => {
		expect(loginSchema.parse(valid)).toEqual(valid);
	});

	test('quita los espacios del número de documento', () => {
		expect(loginSchema.parse({ ...valid, documentNumber: ' 52880921 ' }).documentNumber).toBe('52880921');
	});

	test.each(['1234', '1234567890123', '10987-654', 'abcde', ''])('rechaza el documento "%s"', (documentNumber) => {
		expect(messages({ ...valid, documentNumber })).toEqual(['Solo números, entre 5 y 12 dígitos']);
	});

	test.each(['12345', '123456789012'])('acepta el documento de longitud límite "%s"', (documentNumber) => {
		expect(messages({ ...valid, documentNumber })).toEqual([]);
	});

	test('pide la fecha si está vacía o mal formada', () => {
		expect(messages({ ...valid, issueDate: '' })).toEqual(['Elige la fecha de expedición']);
		expect(messages({ ...valid, issueDate: '15/03/2010' })).toEqual(['Elige la fecha de expedición']);
		expect(messages({ ...valid, issueDate: '2010-02-30' })).toEqual(['Elige la fecha de expedición']);
	});

	test('rechaza fechas posteriores a hoy y acepta la de hoy', () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		vi.setSystemTime(new Date(2026, 11, 12, 23, 30));

		expect(todayIso()).toBe('2026-12-12');
		expect(messages({ ...valid, issueDate: '2026-12-12' })).toEqual([]);
		expect(messages({ ...valid, issueDate: '2026-12-13' })).toEqual(['La fecha no puede ser posterior a hoy']);
	});

	test('rechaza un tipo de documento desconocido', () => {
		expect(loginSchema.safeParse({ ...valid, documentType: 'ti' }).success).toBe(false);
	});
});
