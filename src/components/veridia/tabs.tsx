import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export interface TabItem {
	label: ReactNode;
	href: string;
}

interface TabsProps {
	/** Nombre de la navegación para lectores de pantalla ("Bandeja"). */
	label: string;
	items: ReadonlyArray<TabItem>;
	/** `href` de la pestaña actual. */
	current: string;
	className?: string;
}

/**
 * Secciones de una misma vista (bandeja de la veeduría). Cada pestaña es una
 * ruta propia en el diseño (V1, V1b, V1c, V1d), por eso son enlaces y no un
 * cambio de contenido en la misma página.
 */
export function Tabs({ label, items, current, className }: TabsProps) {
	return (
		<nav aria-label={label} className={cn('inline-flex w-fit gap-1 rounded-pill bg-surface p-1 shadow-soft', className)}>
			{items.map((item) => {
				const active = item.href === current;
				return (
					<a
						key={item.href}
						href={item.href}
						aria-current={active ? 'page' : undefined}
						className={cn(
							'flex h-10 items-center rounded-pill px-5 text-help font-medium text-text-muted hover:text-text',
							active && 'bg-brand-ink text-surface hover:text-surface',
						)}
					>
						{item.label}
					</a>
				);
			})}
		</nav>
	);
}
