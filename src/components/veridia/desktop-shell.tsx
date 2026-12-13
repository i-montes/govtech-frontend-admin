import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export interface SidebarItem {
	label: string;
	icon: ReactNode;
	href: string;
}

interface SidebarProps {
	/** Nombre de la entidad o de la veeduría, bajo el logo. */
	org: string;
	items: ReadonlyArray<SidebarItem>;
	/** `href` de la sección actual. */
	current: string;
	/** Al final de la tarjeta (cerrar sesión). */
	footer?: ReactNode;
	className?: string;
}

/** Navegación del panel: tarjeta blanca flotante, el activo es una pill oscura. */
export function Sidebar({ org, items, current, footer, className }: SidebarProps) {
	return (
		<nav
			aria-label="Panel"
			className={cn('sticky top-4 m-4 flex h-[calc(100dvh-2rem)] w-sidebar shrink-0 flex-col gap-1 self-start rounded-lg bg-surface px-3 py-5 shadow-soft', className)}
		>
			<div className="flex flex-col gap-2 px-3 pt-1 pb-5">
				<img src="/brand/veridia-principal.svg" alt="Veridia" className="h-7.5 w-auto self-start" />
				<span className="text-caption font-normal text-text-muted">{org}</span>
			</div>
			{items.map((item) => {
				const active = item.href === current;
				return (
					<a
						key={item.href}
						href={item.href}
						aria-current={active ? 'page' : undefined}
						className={cn(
							'flex h-11 items-center gap-3 rounded-pill px-4 text-label font-normal text-text hover:bg-tint [&_svg]:size-5',
							active && 'bg-brand-ink font-medium text-surface hover:bg-brand-ink',
						)}
					>
						{item.icon}
						{item.label}
					</a>
				);
			})}
			{footer && <div className="mt-auto border-t border-border px-1 pt-4">{footer}</div>}
		</nav>
	);
}

interface DesktopShellProps {
	sidebar: ReactNode;
	children: ReactNode;
	className?: string;
}

/** Marco del panel de escritorio: Sidebar a la izquierda y el contenido. */
export function DesktopShell({ sidebar, children, className }: DesktopShellProps) {
	return (
		<div className={cn('flex min-h-dvh bg-bg', className)}>
			{sidebar}
			<main className="flex min-w-0 flex-1 flex-col gap-5.5 py-9 pr-10 pl-6">{children}</main>
		</div>
	);
}

interface PageHeaderProps {
	title: ReactNode;
	description?: ReactNode;
	/** Enlace de regreso arriba del título ("‹ Apoyos y puntos"). */
	back?: { label: string; href: string };
	/** Botones a la derecha. */
	actions?: ReactNode;
}

/** Título de una vista del panel. */
export function PageHeader({ title, description, back, actions }: PageHeaderProps) {
	return (
		<div className="flex flex-col gap-5.5">
			{back && (
				<a href={back.href} className="w-fit text-label text-text hover:underline">
					‹ {back.label}
				</a>
			)}
			<header className="flex items-end justify-between gap-4">
				<div className="flex flex-col gap-1.5">
					<h1 className="text-display">{title}</h1>
					{description && <p className="text-label font-normal text-text-muted">{description}</p>}
				</div>
				{actions && <div className="flex shrink-0 items-center gap-3">{actions}</div>}
			</header>
		</div>
	);
}
