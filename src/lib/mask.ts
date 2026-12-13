/*
 * Datos personales siempre enmascarados (BRAND.md): documento `···· 4567`,
 * celular `***4521`, nombre `Mar** L***`.
 */

function lastDigits(value: string, count = 4): string {
	return value.replace(/\D/g, '').slice(-count);
}

/** `···· 4567` */
export function maskDocument(documentNumber: string): string {
	return `···· ${lastDigits(documentNumber)}`;
}

/**
 * `***4521` (`stars`, en el inicio de sesión) o `··· 4521` (`dots`, en la
 * verificación y el registro). Las pantallas usan las dos formas.
 */
export function maskPhone(phone: string, style: 'stars' | 'dots' = 'stars'): string {
	const last = lastDigits(phone);
	return style === 'stars' ? `***${last}` : `··· ${last}`;
}

/** `María López` → `Mar** L***` */
export function maskName(fullName: string): string {
	const [first = '', ...rest] = fullName.trim().split(/\s+/);
	const last = rest.at(-1);
	const maskedFirst = `${first.slice(0, 3)}**`;
	return last ? `${maskedFirst} ${last.charAt(0)}***` : maskedFirst;
}
