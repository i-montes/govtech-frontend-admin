import type { DocumentType } from './schemas';

/**
 * `clave` de una persona en la lista del punto: la lista solo trae datos
 * enmascarados, así que el documento escrito se convierte en su clave para
 * buscarla sin señal.
 *
 * Pendiente backend: la doc no dice cómo se calcula. Se supone SHA-256 de
 * `clave_lista:tipo:numero` en hexadecimal; si es otro, solo cambia esta función.
 */
export async function listKey(listSecret: string, documentType: DocumentType, documentNumber: string): Promise<string> {
	const data = new TextEncoder().encode(`${listSecret}:${documentType}:${documentNumber}`);
	const digest = await crypto.subtle.digest('SHA-256', data);
	return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
