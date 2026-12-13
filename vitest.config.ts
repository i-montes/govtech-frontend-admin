import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Config independiente de astro.config: el plugin de Cloudflare no es compatible con Vitest
// y las pruebas cubren módulos TS/React, no páginas .astro.
export default defineConfig({
	resolve: {
		// Igual que astro.config: `cn` (también el de shadcn) usa la configuración con los tokens de Veridia.
		alias: [
			{ find: /^cn$/, replacement: fileURLToPath(new URL('./src/lib/cn.ts', import.meta.url)) },
			{ find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
		],
	},
	test: {
		environment: 'jsdom',
		setupFiles: ['./src/test/setup.ts'],
		include: ['src/**/*.test.{ts,tsx}'],
		env: {
			PUBLIC_API_URL: 'http://api.test',
		},
		restoreMocks: true,
		// setScreenWidth (src/test/media.ts) simula matchMedia con vi.stubGlobal.
		unstubGlobals: true,
	},
});
