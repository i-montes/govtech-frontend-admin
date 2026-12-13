/**
 * Navegación del navegador. Está aislada aquí porque jsdom no implementa navegación:
 * en pruebas este módulo se simula (igual que la red con MSW).
 */
export function navigateTo(url: string) {
	window.location.assign(url);
}

export function replaceWith(url: string) {
	window.location.replace(url);
}

/**
 * Ruta interna segura a partir del parámetro `next`. Evita open redirects:
 * solo acepta rutas relativas al sitio, no `//otro-dominio` ni `/\otro-dominio`.
 */
export function getSafeNext(search: string, fallback = '/') {
	const next = new URLSearchParams(search).get('next');
	if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback;
	return next;
}
