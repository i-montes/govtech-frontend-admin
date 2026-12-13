import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

interface SidePanelProps {
	/** Nombre del panel para lectores de pantalla. */
	label?: string;
	children: ReactNode;
	className?: string;
}

/**
 * Columna lateral del panel (380 px): reglas, contexto y resúmenes junto a un
 * formulario o detalle (A3a, A3b, V2). No hay guía propia en design-handoff:
 * sigue el `aside` de esas pantallas.
 */
export function SidePanel({ label, children, className }: SidePanelProps) {
	return (
		<aside aria-label={label} className={cn('flex w-full shrink-0 flex-col gap-4 lg:w-panel', className)}>
			{children}
		</aside>
	);
}
