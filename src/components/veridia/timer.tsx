import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

function formatSeconds(total: number): string {
	const safe = Math.max(0, Math.floor(total));
	const minutes = Math.floor(safe / 60);
	const seconds = safe % 60;
	return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

interface TimerProps {
	/** Texto a la izquierda: "El código vence en". */
	label: ReactNode;
	/** Segundos que faltan. En 0 se muestra vencido. Ver `useCountdown`. */
	seconds: number;
	/** Texto bajo la tarjeta: "Intento 1 de 3". */
	help?: ReactNode;
	className?: string;
}

/** Cuenta regresiva del código o del bloqueo temporal. */
export function Timer({ label, seconds, help, className }: TimerProps) {
	const expired = seconds <= 0;
	return (
		<div className={cn('flex max-w-90 flex-col gap-2', className)}>
			<div
				role="timer"
				className={cn(
					'flex items-center justify-between gap-3 rounded-lg bg-tint px-5 py-4',
					expired && 'bg-stop-bg',
				)}
			>
				<span className={cn('text-label font-normal text-text-muted', expired && 'text-stop')}>{label}</span>
				<span className={cn('text-timer text-brand-ink tabular-nums', expired && 'text-stop')}>
					{formatSeconds(seconds)}
				</span>
			</div>
			{help && <p className="text-help text-text-muted">{help}</p>}
		</div>
	);
}
