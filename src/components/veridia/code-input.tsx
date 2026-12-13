import type { ReactNode } from 'react';
import { REGEXP_ONLY_DIGITS, type SlotProps } from 'input-otp';

import { InputOTP } from '@/components/ui/input-otp';
import { cn } from '@/lib/utils';

const LENGTH = 4;

interface CodeInputProps {
	/** Nombre del campo para lectores de pantalla ("Código de 4 dígitos"). */
	label: string;
	value: string;
	onChange: (value: string) => void;
	onComplete?: (value: string) => void;
	error?: boolean;
	/** Texto bajo las cajas, por ejemplo "Intento 2 de 3". */
	help?: ReactNode;
	/** Muestra puntos en vez de dígitos (PIN). */
	masked?: boolean;
	disabled?: boolean;
	autoFocus?: boolean;
	id?: string;
}

function Cell({ slot, error, masked }: { slot: SlotProps; error: boolean; masked: boolean }) {
	return (
		<div
			data-active={slot.isActive}
			className={cn(
				'relative flex h-16 min-w-0 items-center justify-center rounded-md border-[1.5px] border-border-strong bg-surface text-timer text-text transition-shadow',
				slot.isActive && 'border-brand-blue ring-4 ring-tint',
				error && 'border-stop bg-stop-bg',
			)}
		>
			{slot.char !== null && (masked ? <span aria-hidden className="size-3 rounded-pill bg-text" /> : slot.char)}
			{slot.hasFakeCaret && (
				<span aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
					<span className="h-7 w-px animate-caret-blink bg-text duration-1000" />
				</span>
			)}
		</div>
	);
}

/** Cuatro cajas de un dígito para el código o el PIN. El foco salta solo. */
export function CodeInput({
	label,
	value,
	onChange,
	onComplete,
	error = false,
	help,
	masked = false,
	disabled,
	autoFocus,
	id,
}: CodeInputProps) {
	const helpId = id ? `${id}-help` : undefined;
	return (
		<div className="flex flex-col gap-2">
			<InputOTP
				id={id}
				maxLength={LENGTH}
				pattern={REGEXP_ONLY_DIGITS}
				inputMode="numeric"
				autoComplete={masked ? 'off' : 'one-time-code'}
				aria-label={label}
				aria-invalid={error || undefined}
				aria-describedby={help ? helpId : undefined}
				value={value}
				onChange={onChange}
				onComplete={onComplete}
				disabled={disabled}
				autoFocus={autoFocus}
				containerClassName="max-w-90"
				render={({ slots }) => (
					<div className="grid w-full grid-cols-4 gap-3">
						{slots.map((slot, index) => (
							<Cell key={index} slot={slot} error={error} masked={masked} />
						))}
					</div>
				)}
			/>
			{help && (
				<p id={helpId} className={cn('text-help text-text-muted', error && 'text-stop')}>
					{help}
				</p>
			)}
		</div>
	);
}
