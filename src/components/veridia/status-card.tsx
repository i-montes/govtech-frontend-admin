import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';
import { StatusIcon, type Status } from '@/components/veridia/status-icon';

const statusClasses: Record<Status, string> = {
	ok: 'bg-ok-bg text-ok',
	warn: 'bg-warn-bg text-warn',
	stop: 'bg-stop-bg text-stop',
	none: 'bg-none-bg text-none-fg',
};

const defaultKicker: Record<Status, string> = {
	ok: 'VERDE',
	warn: 'AMARILLO',
	stop: 'ROJO',
	none: 'SIN HISTORIAL',
};

interface StatusCardProps {
	status: Status;
	/** "No tiene apoyos incompatibles". */
	title: ReactNode;
	/** Una línea de qué hacer. */
	children?: ReactNode;
	/** Etiqueta junto al ícono. Por defecto VERDE, AMARILLO, ROJO o SIN HISTORIAL. */
	kicker?: string;
	/** Nivel del título: h1 cuando es el resultado de la pantalla. */
	headingLevel?: 'h1' | 'h2';
	className?: string;
}

/** Resultado del semáforo: color, forma y texto siempre juntos. `stop` también cubre bloqueos. */
export function StatusCard({ status, title, children, kicker, headingLevel = 'h1', className }: StatusCardProps) {
	const Heading = headingLevel;
	return (
		<section className={cn('flex flex-col gap-1.5 rounded-lg p-5 shadow-soft', statusClasses[status], className)}>
			<div className="flex items-center gap-3">
				<span className="inline-flex size-12 shrink-0 items-center justify-center rounded-pill bg-surface">
					<StatusIcon status={status} className="size-7.5" />
				</span>
				<span className="text-caption font-semibold tracking-[0.06em]">{kicker ?? defaultKicker[status]}</span>
			</div>
			<Heading className="mt-1 text-status-title text-text">{title}</Heading>
			{children && <p className="text-help text-text">{children}</p>}
		</section>
	);
}
