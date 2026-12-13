import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';

interface SegmentedProps<T extends string> {
	/** Nombre del grupo para lectores de pantalla. */
	label: string;
	options: ReadonlyArray<{ value: T; label: string }>;
	value: T;
	onValueChange: (value: T) => void;
	className?: string;
}

/** Elección entre 2 y 4 opciones cortas. Siempre hay una elegida. */
export function Segmented<T extends string>({ label, options, value, onValueChange, className }: SegmentedProps<T>) {
	return (
		<ToggleGroup
			type="single"
			aria-label={label}
			value={value}
			// Radix permite deseleccionar con un segundo clic; aquí siempre debe quedar una.
			onValueChange={(next) => {
				const option = options.find((o) => o.value === next);
				if (option) onValueChange(option.value);
			}}
			spacing={1}
			className={cn('grid w-full auto-cols-fr grid-flow-col rounded-pill bg-surface p-1 shadow-soft', className)}
		>
			{options.map((option) => (
				<ToggleGroupItem
					key={option.value}
					value={option.value}
					className="h-auto min-h-11 whitespace-normal rounded-pill px-3 py-1 text-label leading-tight font-medium text-text-muted hover:bg-tint hover:text-text data-[state=on]:bg-brand-ink data-[state=on]:font-semibold data-[state=on]:text-surface"
				>
					{option.label}
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	);
}
