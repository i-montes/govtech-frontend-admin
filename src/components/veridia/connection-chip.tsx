import { cn } from '@/lib/utils';

interface ConnectionChipProps {
	online: boolean;
	/** Entregas que esperan envío. Solo se muestra sin conexión. */
	pending?: number;
	className?: string;
}

/** Estado de conexión arriba a la derecha de la app del funcionario. */
export function ConnectionChip({ online, pending = 0, className }: ConnectionChipProps) {
	return (
		<span
			role="status"
			className={cn(
				'inline-flex items-center gap-2 rounded-pill px-3.5 py-2 text-caption',
				online ? 'bg-surface text-text shadow-soft' : 'bg-brand-ink text-surface',
				className,
			)}
		>
			<span
				aria-hidden
				className={cn('size-2 rounded-pill', online ? 'bg-ok' : 'bg-transparent ring-2 ring-surface ring-inset')}
			/>
			{online ? 'En línea' : 'Sin conexión'}
			{!online && pending > 0 && <span className="text-on-hero-muted">· {pending} por enviar</span>}
		</span>
	);
}
