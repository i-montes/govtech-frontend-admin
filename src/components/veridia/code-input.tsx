import type { ReactNode } from 'react';
import { REGEXP_ONLY_DIGITS } from 'input-otp';

import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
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
	disabled?: boolean;
	autoFocus?: boolean;
}

/** Cuatro cajas de un dígito para el código o el PIN. El foco salta solo. */
export function CodeInput({ label, value, onChange, onComplete, error = false, help, disabled, autoFocus }: CodeInputProps) {
	return (
		<div className="flex flex-col gap-2">
			<InputOTP
				maxLength={LENGTH}
				pattern={REGEXP_ONLY_DIGITS}
				inputMode="numeric"
				autoComplete="one-time-code"
				aria-label={label}
				aria-invalid={error || undefined}
				value={value}
				onChange={onChange}
				onComplete={onComplete}
				disabled={disabled}
				autoFocus={autoFocus}
				containerClassName="max-w-90"
			>
				<InputOTPGroup className="grid w-full grid-cols-4 gap-3 has-aria-invalid:ring-0">
					{Array.from({ length: LENGTH }, (_, index) => (
						<InputOTPSlot
							key={index}
							index={index}
							aria-invalid={error || undefined}
							className={cn(
								'h-16 w-full rounded-md border-[1.5px] border-border-strong bg-surface text-timer text-text first:rounded-md first:border-l-[1.5px] last:rounded-md',
								'data-[active=true]:border-brand-blue data-[active=true]:ring-4 data-[active=true]:ring-tint',
								error && 'border-stop bg-stop-bg data-[active=true]:border-stop',
							)}
						/>
					))}
				</InputOTPGroup>
			</InputOTP>
			{help && <p className={cn('text-help text-text-muted', error && 'text-stop')}>{help}</p>}
		</div>
	);
}
