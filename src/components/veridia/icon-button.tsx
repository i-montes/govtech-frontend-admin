import type { ComponentProps, ReactNode } from 'react';

import { Button as ShadcnButton } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type IconButtonVariant = 'default' | 'on-hero' | 'dark';

const variantClasses: Record<IconButtonVariant, string> = {
	default: 'bg-surface text-text shadow-soft hover:bg-tint',
	'on-hero': 'bg-surface/12 text-surface hover:bg-surface/20',
	dark: 'bg-brand-ink text-surface hover:bg-brand-ink/90',
};

interface IconButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
	/** Texto para lectores de pantalla: es obligatorio porque no hay texto visible. */
	label: string;
	children: ReactNode;
	variant?: IconButtonVariant;
	href?: string;
}

/** Botón circular de 44 px con un ícono: volver, notificaciones, filtros. */
export function IconButton({ label, children, variant = 'default', href, className, ...props }: IconButtonProps) {
	const classes = cn(
		'size-icon-btn rounded-pill border-0 [&_svg:not([class*=size-])]:size-5',
		variantClasses[variant],
		className,
	);

	if (href) {
		return (
			<ShadcnButton asChild variant="ghost" size="icon" className={classes}>
				<a href={href} aria-label={label}>
					{children}
				</a>
			</ShadcnButton>
		);
	}

	return (
		<ShadcnButton variant="ghost" size="icon" aria-label={label} className={classes} {...props}>
			{children}
		</ShadcnButton>
	);
}
