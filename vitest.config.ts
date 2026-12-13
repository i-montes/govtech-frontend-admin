import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Config independiente de astro.config: el plugin de Cloudflare no es compatible con Vitest
// y las pruebas cubren módulos TS/React, no páginas .astro.
export default defineConfig({
	resolve: {
		alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
	},
	test: {
		environment: 'jsdom',
		setupFiles: ['./src/test/setup.ts'],
		include: ['src/**/*.test.{ts,tsx}'],
		env: {
			PUBLIC_API_URL: 'http://api.test',
		},
		restoreMocks: true,
	},
});
