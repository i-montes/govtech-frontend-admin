import { z } from 'zod';

import { DEFAULT_LIST_FILE, duplicateCases, listStats, type DuplicateCase } from '@/mocks/panel-list';

/*
 * Lista de la entidad y revisión de posibles duplicados (A1, A1a). La API todavía
 * no tiene estas rutas: este módulo hace de servidor de la demo y guarda en
 * sessionStorage el archivo cargado, las decisiones y si la lista se publicó.
 * Pendiente backend: subir el archivo y decidir con apiFetch.
 */

export type DuplicateDecision = 'distinct' | 'merge';

const stateSchema = z.object({
	file: z.object({ name: z.string(), uploadedAt: z.string() }),
	decisions: z.record(z.string(), z.object({ decision: z.enum(['distinct', 'merge']), reason: z.string() })),
	publishedAt: z.string().nullable(),
});
export type ListState = z.infer<typeof stateSchema>;

const KEY = 'veridia-demo-lista';

/** Extensiones que acepta la carga ("como la tengas: Excel o CSV"). */
export const LIST_EXTENSIONS = ['.xlsx', '.xls', '.csv'] as const;

function initial(now: Date): ListState {
	const uploaded = new Date(now);
	uploaded.setHours(10, 20, 0, 0);
	return { file: { name: DEFAULT_LIST_FILE, uploadedAt: uploaded.toISOString() }, decisions: {}, publishedAt: null };
}

export function loadList(now = new Date()): ListState {
	const raw = sessionStorage.getItem(KEY);
	if (raw) {
		try {
			const parsed = stateSchema.safeParse(JSON.parse(raw));
			if (parsed.success) return parsed.data;
		} catch {
			// Estado dañado: se vuelve a empezar.
		}
	}
	return initial(now);
}

function save(state: ListState) {
	sessionStorage.setItem(KEY, JSON.stringify(state));
	return state;
}

export function isListFile(name: string) {
	const lower = name.toLowerCase();
	return LIST_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

/**
 * Carga un archivo nuevo. En la demo Temis siempre encuentra los mismos casos;
 * un archivo nuevo empieza sin decisiones y sin publicar.
 */
export function uploadList(name: string, now = new Date()) {
	if (!isListFile(name)) throw new Error('Formato no admitido');
	return save({ file: { name, uploadedAt: now.toISOString() }, decisions: {}, publishedAt: null });
}

export function getDuplicates(): ReadonlyArray<DuplicateCase> {
	return duplicateCases;
}

/** Solo los de certeza media pasan a revisión humana. */
export function getReviewable(code: string): DuplicateCase | null {
	return duplicateCases.find((c) => c.code === code && c.certainty === 'medium') ?? null;
}

export function pendingReviews(state: ListState) {
	return duplicateCases.filter((c) => c.certainty === 'medium' && !state.decisions[c.code]).length;
}

export function stats() {
	return { ...listStats, duplicates: duplicateCases.length };
}

export function decideDuplicate(code: string, decision: DuplicateDecision, reason: string) {
	if (!getReviewable(code)) throw new Error(`No hay revisión pendiente para ${code}`);
	const state = loadList();
	return save({ ...state, decisions: { ...state.decisions, [code]: { decision, reason } }, publishedAt: null });
}

export function publishList(now = new Date()) {
	const state = loadList();
	if (pendingReviews(state) > 0) throw new Error('Quedan duplicados por revisar');
	return save({ ...state, publishedAt: now.toISOString() });
}
