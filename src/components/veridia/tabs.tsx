import { type ReactNode, useEffect, useRef } from 'react';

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
	const navRef = useRef<HTMLElement>(null);

	// En el celular las pestañas no caben: se deslizan de lado y la actual
	// queda centrada a la vista. Se mueve solo la barra, nunca la página.
	useEffect(() => {
		const nav = navRef.current;
		const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
		if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
		nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
	}, [current]);

	return (
		<nav
			ref={navRef}
			aria-label={label}
			className={cn(
				'relative inline-flex w-fit max-w-full gap-1 overflow-x-auto rounded-pill bg-surface p-1 shadow-soft [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
				className,
			)}
		>
			{items.map((item) => {
				const active = item.href === current;
				return (
					<a
						key={item.href}
						href={item.href}
						aria-current={active ? 'page' : undefined}
						className={cn(
							'flex h-10 shrink-0 items-center rounded-pill px-5 text-help font-medium whitespace-nowrap text-text-muted hover:text-text',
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
