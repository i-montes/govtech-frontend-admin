import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

const heroSurface = 'relative isolate overflow-hidden bg-linear-125 from-hero-start from-10% to-hero-end text-surface';

/** Círculo translúcido de textura (`.vd-hero::after`). */
function HeroTexture() {
	return (
		<span
			aria-hidden
			className="pointer-events-none absolute -right-10 -bottom-15 -z-10 size-50 rounded-pill bg-surface/6"
		/>
	);
}

interface HeroCardProps {
	children: ReactNode;
	/** Si se da, toda la tarjeta es un enlace. */
	href?: string;
	/** Si se da, toda la tarjeta es un botón (p. ej. "Nueva entrega" en la jornada). */
	onClick?: () => void;
	className?: string;
}

/** Tarjeta oscura en degradado. Una por pantalla y nunca para estados (eso es StatusCard). */
export function HeroCard({ children, href, onClick, className }: HeroCardProps) {
	const classes = cn(heroSurface, 'flex flex-col gap-1 rounded-lg px-6 py-5 shadow-float', className);
	if (onClick) {
		return (
			<button type="button" onClick={onClick} className={cn(classes, 'text-left')}>
				<HeroTexture />
				{children}
			</button>
		);
	}
	if (href) {
		return (
			<a href={href} className={cn(classes, 'no-underline')}>
				<HeroTexture />
				{children}
			</a>
		);
	}
	return (
		<section className={classes}>
			<HeroTexture />
			{children}
		</section>
	);
}

export function HeroKicker({ children }: { children: ReactNode }) {
	return <span className="text-help text-on-hero-muted">{children}</span>;
}

/** Cifra grande: 40 px / 500, cifras tabulares. */
export function HeroValue({ children }: { children: ReactNode }) {
	return <span className="text-hero tabular-nums">{children}</span>;
}

export function HeroMeta({ children }: { children: ReactNode }) {
	return <span className="text-help text-on-hero-muted">{children}</span>;
}

interface HeroTitleProps {
	/** Primera línea, en blanco. */
	children: ReactNode;
	/** Segunda línea, en azul claro. */
	accent?: ReactNode;
}

export function HeroTitle({ children, accent }: HeroTitleProps) {
	return (
		<h1 className="text-title">
			{children}
			{accent && <span className="block text-on-hero-accent">{accent}</span>}
		</h1>
	);
}

interface HeroHeaderProps {
	/** IconButtons translúcidos (`variant="on-hero"`) arriba. */
	actions?: ReactNode;
	children: ReactNode;
	className?: string;
}

/** Encabezado de pantalla en hero: el contenido de abajo sube en un `HeroSheet`. */
export function HeroHeader({ actions, children, className }: HeroHeaderProps) {
	return (
		<header className={cn(heroSurface, 'flex flex-col gap-4 px-5 pt-4 pb-12', className)}>
			<HeroTexture />
			{actions && <div className="flex items-center justify-between gap-3">{actions}</div>}
			{children}
		</header>
	);
}

/** Hoja que sube sobre el hero (`.vd-sheet`, radio xl). */
export function HeroSheet({ children, className }: { children: ReactNode; className?: string }) {
	return <div className={cn('relative -mt-6 rounded-t-xl bg-bg p-5', className)}>{children}</div>;
}
