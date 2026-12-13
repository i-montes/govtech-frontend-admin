import { describe, expect, test } from 'vitest';
import { getSafeNext } from './navigation';

describe('getSafeNext', () => {
	test.each([
		['?next=/usuarios', '/usuarios'],
		['?next=%2Fusuarios%3Fpage%3D2', '/usuarios?page=2'],
	])('acepta la ruta interna %s', (search, expected) => {
		expect(getSafeNext(search)).toBe(expected);
	});

	test.each(['', '?next=', '?next=https://evil.com', '?next=//evil.com', '?next=/\\evil.com', '?next=javascript:alert(1)'])(
		'rechaza %s y usa el fallback',
		(search) => {
			expect(getSafeNext(search)).toBe('/');
		},
	);
});
