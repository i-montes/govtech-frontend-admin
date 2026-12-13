// @ts-check
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';

import cloudflare from '@astrojs/cloudflare';

import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  adapter: cloudflare(),

  vite: {
    plugins: [tailwindcss()],
    resolve: {
      // Todo import de 'cn' (también los de shadcn en components/ui) usa el
      // cn configurado con los tokens de Veridia. 'cn/config' no se redirige.
      alias: [{ find: /^cn$/, replacement: fileURLToPath(new URL('./src/lib/cn.ts', import.meta.url)) }]
    }
  },

  integrations: [react()]
});