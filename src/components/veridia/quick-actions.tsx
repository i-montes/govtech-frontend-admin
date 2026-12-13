import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export interface QuickAction {
	label: string;
	icon: ReactNode;
	href: string;
	/** El principal (Nueva entrega) va resaltado. */
	primary?: boolean;
}

interface QuickActionsProps {
	title: ReactNode;
	actions: ReadonlyArray<QuickAction>;
	className?: string;
}

/** Grilla de 4 accesos de la pantalla de jornada. */
export function QuickActions({ title, actions, className }: QuickActionsProps) {
	return (
		<nav aria-label={typeof title === 'string' ? title : undefined} className={cn('flex flex-col gap-4 rounded-lg bg-surface p-5 shadow-soft', className)}>
			<h2 className="text-label">{title}</h2>
			<ul className="grid grid-cols-4 gap-2">
				{actions.map((action) => (
					<li key={action.href}>
						<a href={action.href} className="flex flex-col items-center gap-2 rounded-md text-center text-caption font-normal text-text">
							<span
								className={cn(
									'inline-flex size-14 items-center justify-center rounded-pill [&_svg]:size-6',
									action.primary ? 'bg-tint-strong text-brand-blue' : 'bg-bg text-brand-ink',
								)}
							>
								{action.icon}
							</span>
							{action.label}
						</a>
					</li>
				))}
			</ul>
		</nav>
	);
}
