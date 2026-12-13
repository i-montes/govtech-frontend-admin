/* Formatos del panel: cifras, montos y fechas como los muestra el diseño. */

/** `2026-12-12` en la hora local. */
export function isoDay(date: Date) {
	const pad = (n: number) => String(n).padStart(2, '0');
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const months = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** `hoy` o `9 dic`. */
export function dayLabel(isoDate: string, now = new Date()) {
	if (isoDate === isoDay(now)) return 'hoy';
	const [, month, day] = isoDate.split('-').map(Number);
	return `${day} ${months[(month ?? 1) - 1]}`;
}

/** `11:05`, hora de Colombia como la ve quien usa el panel. */
export function timeLabel(iso: string) {
	const date = new Date(iso);
	return `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** `1.284`. Intl en español no separa los miles de 4 cifras; el diseño sí. */
export function formatCount(value: number) {
	return String(Math.trunc(value)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** `$500.000` */
export function formatMoney(value: number) {
	return '$' + formatCount(value);
}

/** `Subido hoy 10:20` → `hoy 10:20`; otro día, `9 dic 10:20`. */
export function dayTimeLabel(iso: string, now = new Date()) {
	return `${dayLabel(isoDay(new Date(iso)), now)} ${timeLabel(iso)}`;
}
