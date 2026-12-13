import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

export interface StatItem {
	label: ReactNode;
	value: ReactNode;
}

interface OverviewProps {
	title: ReactNode;
	/** Enlace o acción a la derecha del título. */
	action?: ReactNode;
	items: ReadonlyArray<StatItem>;
	className?: string;
}

/** Tarjeta `tint` con 2 a 4 cifras separadas por líneas. Móvil y cabeceras de detalle. */
export function Overview({ title, action, items, className }: OverviewProps) {
	return (
		<section className={cn('flex flex-col gap-4 rounded-lg bg-tint p-5', className)}>
			<div className="flex items-center justify-between gap-3 text-label">
				<h2>{title}</h2>
				{action}
			</div>
			<dl className="grid auto-cols-fr grid-flow-col">
				{items.map((item, index) => (
					<div
						key={index}
						className="flex flex-col gap-0.5 border-l border-tint-strong px-4 first:border-l-0 first:pl-0"
					>
						<dt className="text-caption font-normal text-text-muted">{item.label}</dt>
						<dd className="order-first text-stat tabular-nums">{item.value}</dd>
					</div>
				))}
			</dl>
		</section>
	);
}

interface StatProps extends StatItem {
	/** La cifra que pide acción va en degradado hero. */
	action?: boolean;
	className?: string;
}

/** Tarjeta de cifra suelta del panel, en filas de 3 o 4. */
export function Stat({ label, value, action = false, className }: StatProps) {
	return (
		<div
			className={cn(
				'flex min-w-40 flex-1 flex-col gap-0.5 rounded-lg p-5',
				action ? 'bg-linear-125 from-hero-start to-hero-end text-surface' : 'bg-surface shadow-soft',
				className,
			)}
		>
			<span className="text-stat tabular-nums">{value}</span>
			<span className={cn('text-help', action ? 'text-on-hero-muted' : 'text-text-muted')}>{label}</span>
		</div>
	);
}
