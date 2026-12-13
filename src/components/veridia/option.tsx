import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface OptionListProps<T extends string> {
	/** Pregunta o nombre de la lista, para lectores de pantalla. */
	label: string;
	options: ReadonlyArray<{ value: T; label: ReactNode }>;
	value: T | null;
	onValueChange: (value: T) => void;
	className?: string;
}

/**
 * Lista cerrada de motivos (amarillo, reportar error). Toda la fila es clicable.
 */
export function OptionList<T extends string>({ label, options, value, onValueChange, className }: OptionListProps<T>) {
	return (
		<div role="radiogroup" aria-label={label} className={cn('flex flex-col gap-2', className)}>
			{options.map((option) => {
				const selected = option.value === value;
				return (
					<button
						key={option.value}
						type="button"
						role="radio"
						aria-checked={selected}
						onClick={() => onValueChange(option.value)}
						className={cn(
							'flex min-h-14 w-full items-center gap-3 rounded-md bg-surface px-4 text-left text-label font-normal text-text shadow-soft',
							selected && 'bg-tint font-medium shadow-none ring-2 ring-brand-blue ring-inset',
						)}
					>
						<span
							aria-hidden
							className={cn(
								'size-5.5 shrink-0 rounded-pill border-[1.5px] border-border-strong',
								selected && 'border-[7px] border-brand-blue',
							)}
						/>
						{option.label}
					</button>
				);
			})}
		</div>
	);
}
