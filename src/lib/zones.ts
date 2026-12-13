/** Comunas y zona rural de Cali: prerregistro (F12) y puntos de entrega (A3b). */
export const cityZones: ReadonlyArray<{ value: string; label: string }> = [
	...Array.from({ length: 22 }, (_, index) => ({ value: `comuna-${index + 1}`, label: `Comuna ${index + 1}` })),
	{ value: 'rural', label: 'Zona rural' },
];

export function zoneLabel(value: string) {
	return cityZones.find((zone) => zone.value === value)?.label ?? value;
}
