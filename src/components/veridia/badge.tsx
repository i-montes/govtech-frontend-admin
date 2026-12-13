import type { ReactNode } from 'react';

import { Badge as ShadcnBadge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export type BadgeVariant = 'ok' | 'warn' | 'stop' | 'none' | 'ink' | 'dashed';

const variantClasses: Record<BadgeVariant, string> = {
	ok: 'bg-ok-bg text-ok',
	warn: 'bg-warn-bg text-warn',
	stop: 'bg-stop-bg text-stop',
	none: 'bg-surface text-none-fg',
	ink: 'bg-brand-ink text-surface',
	dashed: 'bg-surface text-none-fg ring-1 ring-border-strong ring-inset',
};

interface BadgeProps {
	variant: BadgeVariant;
	children: ReactNode;
	/** Ícono de 14 px. Los niveles de verificación siempre lo llevan. */
	icon?: ReactNode;
	className?: string;
}

/** Estado corto en tablas y tarjetas. Nunca solo color: va con texto y, en niveles, ícono. */
export function Badge({ variant, children, icon, className }: BadgeProps) {
	return (
		<ShadcnBadge
			className={cn(
				'h-auto gap-1.5 rounded-pill px-3 py-1 text-caption leading-5 [&>svg]:size-3.5!',
				variantClasses[variant],
				className,
			)}
		>
			{icon}
			{children}
		</ShadcnBadge>
	);
}
