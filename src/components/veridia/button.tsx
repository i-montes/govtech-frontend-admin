import type { ComponentProps, ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';

import { Button as ShadcnButton } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type ButtonVariant = 'primary' | 'ink' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'default' | 'sm';

const base =
	'h-auto min-h-tap gap-3 rounded-pill border-0 px-6 text-body font-semibold disabled:opacity-45 disabled:shadow-none [&_svg:not([class*=size-])]:size-5';

const variantClasses: Record<ButtonVariant, string> = {
	primary:
		'min-h-button justify-between bg-linear-120 from-hero-start to-hero-end pr-2 text-heading text-surface shadow-float hover:bg-transparent hover:text-surface hover:opacity-95',
	/** Acción principal del panel de escritorio: sólida, sin flecha (A2, A2a). */
	ink: 'min-h-12 bg-brand-ink text-surface hover:bg-brand-ink hover:text-surface hover:opacity-90',
	secondary: 'bg-surface text-text shadow-soft hover:bg-tint',
	ghost: 'border-[1.5px] border-border-strong bg-transparent text-text hover:bg-surface',
	danger: 'border-[1.5px] border-stop bg-surface text-stop hover:bg-stop-bg hover:text-stop',
};

const sizeClasses: Record<ButtonSize, string> = {
	default: '',
	sm: 'min-h-9 px-4 text-caption font-semibold',
};

interface ButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
	children: ReactNode;
	variant?: ButtonVariant;
	size?: ButtonSize;
	/** Ancho completo: la acción principal al pie en móvil. */
	block?: boolean;
	/** Si se da, se pinta como enlace con el mismo aspecto. */
	href?: string;
}

/** Botón de Veridia. Una sola `primary` por pantalla. */
export function Button({
	children,
	variant = 'secondary',
	size = 'default',
	block = false,
	href,
	className,
	...props
}: ButtonProps) {
	const classes = cn(base, variantClasses[variant], sizeClasses[size], block && 'w-full', className);
	const content = (
		<>
			{children}
			{variant === 'primary' && (
				<span className="inline-flex size-10 shrink-0 items-center justify-center rounded-pill bg-surface text-brand-ink">
					<ArrowRight aria-hidden />
				</span>
			)}
		</>
	);

	if (href) {
		return (
			<ShadcnButton asChild variant="ghost" className={classes}>
				<a href={href}>{content}</a>
			</ShadcnButton>
		);
	}

	return (
		<ShadcnButton variant="ghost" className={classes} {...props}>
			{content}
		</ShadcnButton>
	);
}

interface TextLinkProps extends ComponentProps<'a'> {
	children: ReactNode;
}

/** Enlace de acción (`.vd-link`): Revisar, Llamar, Ver más. */
export function TextLink({ children, className, ...props }: TextLinkProps) {
	return (
		<a
			className={cn(
				'inline-flex items-center gap-1.5 rounded-sm font-semibold text-brand-blue hover:underline hover:underline-offset-4',
				className,
			)}
			{...props}
		>
			{children}
			<ArrowRight aria-hidden className="size-4" />
		</a>
	);
}
