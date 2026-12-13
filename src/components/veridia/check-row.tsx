import { useId, type ReactNode } from 'react';

import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

interface CheckRowProps {
	children: ReactNode;
	checked: boolean;
	onCheckedChange: (checked: boolean) => void;
	error?: ReactNode;
	className?: string;
}

/** Casilla de confirmación en una fila completa clicable (autorización de datos, revisión del documento). */
export function CheckRow({ children, checked, onCheckedChange, error, className }: CheckRowProps) {
	const id = useId();
	return (
		<div className={cn('flex flex-col gap-1.5', className)}>
			<label
				htmlFor={id}
				className={cn(
					'flex min-h-14 cursor-pointer items-center gap-3 rounded-md bg-surface px-4 py-3 text-label font-normal text-text shadow-soft',
					checked && 'bg-tint shadow-none ring-2 ring-brand-blue ring-inset',
					error && !checked && 'ring-2 ring-stop ring-inset',
				)}
			>
				<Checkbox
					id={id}
					checked={checked}
					onCheckedChange={(value) => onCheckedChange(value === true)}
					aria-invalid={Boolean(error) || undefined}
					aria-describedby={error ? `${id}-msg` : undefined}
					className="size-5.5 rounded-[6px] border-[1.5px] border-border-strong bg-surface data-checked:border-brand-blue data-checked:bg-brand-blue [&_svg]:size-4"
				/>
				<span>{children}</span>
			</label>
			{error && (
				<p id={`${id}-msg`} className="text-help text-stop">
					{error}
				</p>
			)}
		</div>
	);
}
