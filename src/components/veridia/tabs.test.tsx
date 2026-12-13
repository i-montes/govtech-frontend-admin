import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';

import { Tabs } from './tabs';

const items = [
	{ label: 'Alertas', href: '/a' },
	{ label: 'Decisiones', href: '/b' },
	{ label: 'Bitácora', href: '/c' },
	{ label: 'Muestra', href: '/d' },
];

// jsdom no calcula tamaños: se simulan una barra de 300 px con contenido de
// 600 px y pestañas de 100 px una tras otra.
const restore: Array<() => void> = [];
function fakeLayout(prop: 'scrollWidth' | 'clientWidth' | 'offsetLeft' | 'offsetWidth', get: (el: HTMLElement) => number) {
	const proto = HTMLElement.prototype;
	const original = Object.getOwnPropertyDescriptor(proto, prop);
	Object.defineProperty(proto, prop, { configurable: true, get(this: HTMLElement) { return get(this); } });
	restore.push(() => (original ? Object.defineProperty(proto, prop, original) : delete (proto as never)[prop]));
}

afterEach(() => {
	while (restore.length) restore.pop()?.();
});

describe('Tabs', () => {
	test('marca la pestaña actual', () => {
		render(<Tabs label="Bandeja" items={items} current="/b" />);
		expect(screen.getByRole('link', { name: 'Decisiones' })).toHaveAttribute('aria-current', 'page');
		expect(screen.getByRole('link', { name: 'Alertas' })).not.toHaveAttribute('aria-current');
	});

	test('si no caben, desliza la barra para centrar la pestaña actual', () => {
		fakeLayout('scrollWidth', (el) => (el.tagName === 'NAV' ? 600 : 0));
		fakeLayout('clientWidth', (el) => (el.tagName === 'NAV' ? 300 : 0));
		fakeLayout('offsetWidth', () => 100);
		fakeLayout('offsetLeft', (el) => items.findIndex((i) => el.getAttribute('href') === i.href) * 100);

		render(<Tabs label="Bandeja" items={items} current="/d" />);

		// Muestra empieza en 300: 300 - (300 - 100) / 2 = 200.
		expect(screen.getByRole('navigation', { name: 'Bandeja' }).scrollLeft).toBe(200);
	});

	test('si caben, no mueve la barra', () => {
		render(<Tabs label="Bandeja" items={items} current="/d" />);
		expect(screen.getByRole('navigation', { name: 'Bandeja' }).scrollLeft).toBe(0);
	});
});
