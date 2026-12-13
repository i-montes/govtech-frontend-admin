import type { ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';

import { IconButton } from '@/components/veridia/icon-button';
import { cn } from '@/lib/utils';

interface MobileShellProps {
	header?: ReactNode;
	children: ReactNode;
	/** Acciones al pie: el botón principal va aquí, a ancho completo. */
	footer?: ReactNode;
	/** BottomNav flotante. Se omite en los pasos de una tarea. */
	nav?: ReactNode;
	className?: string;
}

/** Marco de la app del funcionario: 390 px de ancho máximo, centrado. */
export function MobileShell({ header, children, footer, nav, className }: MobileShellProps) {
	return (
		<div className={cn('mx-auto flex min-h-dvh w-full max-w-97.5 flex-col bg-bg', className)}>
			{header}
			<main className="flex flex-1 flex-col gap-3.5 px-5 py-2">{children}</main>
			{footer && <footer className="flex flex-col gap-2.5 px-5 pt-2.5 pb-6">{footer}</footer>}
			{nav && <div className="sticky bottom-4 mt-auto flex justify-center px-5 pt-4 pb-4">{nav}</div>}
		</div>
	);
}

interface BackAction {
	/** "Volver", "Nueva búsqueda". */
	label: string;
	href?: string;
	onClick?: () => void;
	/** Muestra el texto junto al botón (F08: "Nueva búsqueda"); si no, solo es aria-label. */
	showLabel?: boolean;
}

interface MobileHeaderProps {
	/** Pantalla interna: botón de volver a la izquierda. Sin esto, se muestra el símbolo. */
	back?: BackAction;
	/** Título centrado de las pantallas internas. */
	title?: ReactNode;
	/** A la derecha: ConnectionChip y el IconButton de bloquear. */
	end?: ReactNode;
	className?: string;
}

/** Barra superior sin línea divisoria: flota sobre el fondo. */
export function MobileHeader({ back, title, end, className }: MobileHeaderProps) {
	return (
		<header className={cn('grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-5 pt-4 pb-2', className)}>
			<div className="flex items-center justify-self-start">
				{back ? (
					<span className="flex items-center gap-2.5 text-label font-medium">
						<IconButton label={back.label} href={back.href} onClick={back.onClick}>
							<ChevronLeft aria-hidden />
						</IconButton>
						{back.showLabel && <span aria-hidden className="whitespace-nowrap">{back.label}</span>}
					</span>
				) : (
					<img src="/brand/veridia-simbolo.svg" alt="Verídia" className="h-7.5 w-auto" />
				)}
			</div>
			{title ? <h1 className="text-heading">{title}</h1> : <span />}
			<div className="flex items-center gap-2 justify-self-end">{end}</div>
		</header>
	);
}
