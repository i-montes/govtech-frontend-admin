import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export interface BottomNavItem {
	label: string;
	icon: ReactNode;
	href: string;
}

interface BottomNavProps {
	items: ReadonlyArray<BottomNavItem>;
	/** `href` del destino actual. */
	current: string;
	className?: string;
}

/** Navegación flotante del funcionario. El activo muestra ícono y texto; los demás solo ícono. */
export function BottomNav({ items, current, className }: BottomNavProps) {
	return (
		<nav
			aria-label="Principal"
			className={cn('flex w-full max-w-87.5 items-center justify-between rounded-pill bg-surface p-1.5 shadow-float', className)}
		>
			{items.map((item) => {
				const active = item.href === current;
				return (
					<a
						key={item.href}
						href={item.href}
						aria-current={active ? 'page' : undefined}
						aria-label={active ? undefined : item.label}
						className={cn(
							'inline-flex h-12 min-w-14 items-center justify-center gap-2 rounded-pill px-3 text-help font-medium text-text-muted [&_svg]:size-5',
							active && 'bg-brand-ink px-5 text-surface',
						)}
					>
						{item.icon}
						{active && <span>{item.label}</span>}
					</a>
				);
			})}
		</nav>
	);
}
