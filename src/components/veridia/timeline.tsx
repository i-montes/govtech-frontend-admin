import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export interface TimelineEvent {
	title: ReactNode;
	/** Fecha y quién. */
	meta: ReactNode;
}

interface TimelineProps {
	events: ReadonlyArray<TimelineEvent>;
	className?: string;
}

/** Historia de un caso. Solo lectura. */
export function Timeline({ events, className }: TimelineProps) {
	return (
		<ol className={cn('flex flex-col gap-4', className)}>
			{events.map((event, index) => (
				<li
					key={index}
					className="relative flex gap-4 not-last:before:absolute not-last:before:top-5.5 not-last:before:-bottom-4 not-last:before:left-1.75 not-last:before:w-0.5 not-last:before:bg-tint-strong"
				>
					<span aria-hidden className="mt-0.75 size-4 shrink-0 rounded-pill bg-surface ring-4 ring-brand-blue ring-inset" />
					<div className="flex flex-col">
						<span className="text-label">{event.title}</span>
						<span className="text-help text-text-muted">{event.meta}</span>
					</div>
				</li>
			))}
		</ol>
	);
}
