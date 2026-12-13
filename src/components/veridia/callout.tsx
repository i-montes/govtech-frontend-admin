import type { ReactNode } from 'react';
import { EyeOff, Info, ShieldAlert } from 'lucide-react';

import { cn } from '@/lib/utils';

type CalloutVariant = 'rule' | 'info' | 'masked';

const variantClasses: Record<CalloutVariant, string> = {
	rule: 'bg-linear-125 from-hero-start to-hero-end text-surface',
	info: 'bg-tint text-text',
	masked: 'items-center justify-between bg-surface text-text shadow-soft',
};

const defaultIcon: Record<CalloutVariant, ReactNode> = {
	rule: <ShieldAlert aria-hidden />,
	info: <Info aria-hidden />,
	masked: <EyeOff aria-hidden />,
};

interface CalloutProps {
	/**
	 * rule: una regla que cambia lo que se puede hacer.
	 * info: contexto.
	 * masked: datos personales ocultos, con `action` para pedirlos con motivo.
	 */
	variant: CalloutVariant;
	children: ReactNode;
	icon?: ReactNode;
	/** Botón a la derecha (solo `masked`). */
	action?: ReactNode;
	className?: string;
}

/** Aviso dentro de una vista, siempre con ícono. */
export function Callout({ variant, children, icon, action, className }: CalloutProps) {
	return (
		<div
			className={cn(
				'flex items-start gap-3 rounded-lg px-5 py-4 text-label leading-[1.45] font-normal',
				variantClasses[variant],
				className,
			)}
		>
			<span className={cn('mt-0.5 flex shrink-0 [&_svg]:size-5', variant === 'rule' ? 'text-on-hero-accent' : 'text-brand-blue')}>
				{icon ?? defaultIcon[variant]}
			</span>
			<div className="flex min-w-0 flex-1 flex-col gap-1.5">{children}</div>
			{action && <div className="shrink-0">{action}</div>}
		</div>
	);
}
