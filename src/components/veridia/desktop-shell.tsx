import { useState, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';

import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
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

function NavLinks({ items, current }: Pick<SidebarProps, 'items' | 'current'>) {
	return items.map((item) => {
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
	});
}

function Brand({ org }: { org: string }) {
	return (
		<div className="flex flex-col gap-2 px-3 pt-1 pb-5">
			<img src="/brand/veridia-logo.webp" alt="Verídia" className="h-8 w-auto self-start" />
			<span className="text-caption font-normal text-text-muted">{org}</span>
		</div>
	);
}

/** Navegación del panel: tarjeta blanca flotante, el activo es una pill oscura. */
export function Sidebar({ org, items, current, footer, className }: SidebarProps) {
	return (
		<nav
			aria-label="Panel"
			className={cn('sticky top-4 m-4 flex h-[calc(100dvh-2rem)] w-sidebar shrink-0 flex-col gap-1 self-start rounded-lg bg-surface px-3 py-5 shadow-soft', className)}
		>
			<Brand org={org} />
			<NavLinks items={items} current={current} />
			{footer && <div className="mt-auto border-t border-border px-1 pt-4">{footer}</div>}
		</nav>
	);
}

/**
 * Navegación del panel en pantallas angostas: barra superior con el logo y un
 * botón que abre el mismo menú en un panel deslizable.
 */
export function PanelTopBar({ org, items, current, footer, className }: SidebarProps) {
	const [open, setOpen] = useState(false);
	const section = items.find((item) => item.href === current)?.label;
	return (
		<header
			className={cn('sticky top-0 z-40 flex items-center justify-between gap-3 bg-surface px-5 py-3 shadow-soft', className)}
		>
			<div className="flex min-w-0 flex-col">
				<img src="/brand/veridia-logo.webp" alt="Verídia" className="h-7 w-auto self-start" />
				<span className="truncate text-caption font-normal text-text-muted">{org}</span>
			</div>
			<Sheet open={open} onOpenChange={setOpen}>
				<SheetTrigger asChild>
					<button
						type="button"
						className="flex h-11 shrink-0 items-center gap-2 rounded-pill bg-tint px-4 text-label font-medium text-text [&_svg]:size-5"
					>
						<Menu aria-hidden />
						Menú
					</button>
				</SheetTrigger>
				<SheetContent side="left" showCloseButton={false} className="w-sidebar max-w-[85vw] gap-1 bg-surface px-3 py-5">
					<SheetTitle className="sr-only">Menú del panel{section ? `, estás en ${section}` : ''}</SheetTitle>
					<div className="flex items-start justify-between">
						<Brand org={org} />
						<SheetClose asChild>
							<button
								type="button"
								aria-label="Cerrar menú"
								className="flex size-11 shrink-0 items-center justify-center rounded-pill hover:bg-tint [&_svg]:size-5"
							>
								<X aria-hidden />
							</button>
						</SheetClose>
					</div>
					<nav aria-label="Panel" className="flex flex-col gap-1">
						<NavLinks items={items} current={current} />
					</nav>
					{footer && <div className="mt-auto border-t border-border px-1 pt-4">{footer}</div>}
				</SheetContent>
			</Sheet>
		</header>
	);
}

interface DesktopShellProps {
	sidebar: ReactNode;
	children: ReactNode;
	className?: string;
}

/**
 * Marco del panel: Sidebar a la izquierda y el contenido. En pantallas angostas
 * `sidebar` es la barra superior (PanelTopBar) y el contenido va debajo.
 */
export function DesktopShell({ sidebar, children, className }: DesktopShellProps) {
	return (
		<div className={cn('flex min-h-dvh flex-col bg-bg lg:flex-row', className)}>
			{sidebar}
			<main className="flex min-w-0 flex-1 flex-col gap-5.5 px-5 py-6 lg:py-9 lg:pr-10 lg:pl-6">{children}</main>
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
			<header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
				<div className="flex flex-col gap-1.5">
					<h1 className="text-title lg:text-display">{title}</h1>
					{description && <p className="text-label font-normal text-text-muted">{description}</p>}
				</div>
				{actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
			</header>
		</div>
	);
}
