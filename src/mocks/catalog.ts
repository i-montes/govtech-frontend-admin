import type { CompatibilityTable, Support } from '@/features/funcionario/schemas';

/** Apoyos conocidos por la demo. */
export const supports: Record<string, Support> = {
	mercado: { id: 'mercado', name: 'Mercado', provider: 'Alcaldía de Cali' },
	'kit-trabajo': { id: 'kit-trabajo', name: 'Kit de trabajo', provider: 'Privado' },
	'kit-escolar': { id: 'kit-escolar', name: 'Kit escolar', provider: 'Privado' },
};

/**
 * Tabla de compatibilidad · versión 3. A propósito no hay regla entre Mercado y
 * Kit de trabajo: eso produce el amarillo por compatibilidad (F09).
 */
export const compatibilityTable: CompatibilityTable = {
	version: 3,
	rules: [
		{ a: 'mercado', b: 'mercado', compatible: false },
		{ a: 'mercado', b: 'kit-escolar', compatible: true },
	],
};
