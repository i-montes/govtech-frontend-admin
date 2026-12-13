import { evaluate } from './data';
import { useFuncionarioStore } from './store';

/** Persona consultada en F07 y su resultado del semáforo, para las pantallas de resultado. */
export function useLookup() {
	const lookup = useFuncionarioStore((s) => s.lookup);
	if (!lookup) return null;
	return { lookup, ...evaluate(lookup.entryKey) };
}
