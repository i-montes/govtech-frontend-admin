import { createCn } from 'cn/config';

/*
 * `cn` que conoce los tokens de Veridia. Sin esto, el `cn` por defecto toma
 * `text-label` como color y lo borra al combinarlo con `text-surface`.
 * astro.config.mjs redirige todo `import ... from 'cn'` (incluido shadcn) aquí.
 * Al agregar un token a global.css (@theme), agrégalo también aquí.
 */
export const cn = createCn({
	extend: {
		theme: {
			text: ['display', 'title', 'status-title', 'heading', 'body', 'label', 'help', 'caption', 'timer', 'stat', 'hero'],
			radius: ['pill'],
			shadow: ['soft', 'float'],
			spacing: ['tap', 'icon-btn', 'button', 'field', 'sidebar', 'panel'],
		},
	},
});
