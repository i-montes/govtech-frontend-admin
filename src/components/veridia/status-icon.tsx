import { cn } from '@/lib/utils';

export type Status = 'ok' | 'warn' | 'stop' | 'none';

interface StatusIconProps {
	status: Status;
	className?: string;
}

/**
 * Los cuatro íconos de estado (check, triángulo, X, círculo vacío), copiados de
 * las pantallas. Son decorativos: el estado siempre va también en texto.
 */
export function StatusIcon({ status, className }: StatusIconProps) {
	const classes = cn('size-6 shrink-0', className);

	switch (status) {
		case 'ok':
			return (
				<svg viewBox="0 0 24 24" aria-hidden className={classes}>
					<circle cx="12" cy="12" r="11" className="fill-ok" />
					<path
						d="M7 12.5l3.5 3.5L17 9"
						fill="none"
						strokeWidth="2.6"
						strokeLinecap="round"
						strokeLinejoin="round"
						className="stroke-surface"
					/>
				</svg>
			);
		case 'warn':
			return (
				<svg viewBox="0 0 24 24" aria-hidden className={classes}>
					<path d="M12 2.5L23 21.5H1z" className="fill-warn" />
					<path d="M12 8v5" strokeWidth="2.4" strokeLinecap="round" className="stroke-surface" />
					<circle cx="12" cy="16.5" r="1.3" className="fill-surface" />
				</svg>
			);
		case 'stop':
			return (
				<svg viewBox="0 0 24 24" aria-hidden className={classes}>
					<circle cx="12" cy="12" r="11" className="fill-stop" />
					<path d="M8.5 8.5l7 7M15.5 8.5l-7 7" strokeWidth="2.6" strokeLinecap="round" className="stroke-surface" />
				</svg>
			);
		case 'none':
			return (
				<svg viewBox="0 0 24 24" aria-hidden className={classes}>
					<circle cx="12" cy="12" r="8.5" fill="none" strokeWidth="3" className="stroke-none-fg" />
				</svg>
			);
	}
}
