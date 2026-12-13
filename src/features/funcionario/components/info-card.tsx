import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface InfoCardProps {
	title: ReactNode;
	children?: ReactNode;
	className?: string;
}

/** Tarjeta blanca de contexto: "Lo enviamos al celular ***4521 · Por WhatsApp o SMS". */
export function InfoCard({ title, children, className }: InfoCardProps) {
	return (
		<div className={cn('flex flex-col gap-0.5 rounded-md bg-surface px-4 py-3.5 shadow-soft', className)}>
			<span className="text-label">{title}</span>
			{children && <span className="text-help text-text-muted">{children}</span>}
		</div>
	);
}
