import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';

import { Button } from '@/components/veridia/button';
import { cn } from '@/lib/utils';
import { loadWorkday, type Workday } from '../../data';
import { useFuncionarioStore } from '../../store';
import { InfoCard } from '../info-card';
import { ScreenFrame } from '../screen-frame';

/** Pausa entre pasos: simula la descarga hasta que exista el backend (Fase 5). */
const STEP_DELAY_MS = 700;

// Clases completas por paso para que Tailwind las detecte (sin estilos en línea).
const progressWidth = ['w-0', 'w-1/3', 'w-2/3', 'w-full'] as const;

/** F05 · Descarga cifrada de la lista. */
export function DownloadScreen() {
	const startWorkday = useFuncionarioStore((s) => s.startWorkday);
	const navigate = useFuncionarioStore((s) => s.navigate);
	// La jornada se descarga aquí (al terminar la anterior se borró del celular).
	const [workday, setWorkday] = useState<Workday | null>(null);
	useEffect(() => {
		let active = true;
		void loadWorkday().then((loaded) => {
			if (active) setWorkday(loaded);
		});
		return () => {
			active = false;
		};
	}, []);

	const steps = [
		'Lista del punto descargada y cifrada',
		workday ? `Tabla de compatibilidad · versión ${workday.compatibilityVersion}` : 'Tabla de compatibilidad',
		'Punto y apoyo asignados por el admin',
	];
	const [done, setDone] = useState(0);
	const finished = done === steps.length;

	useEffect(() => {
		// El primer paso termina cuando llega la lista; los demás simulan el avance.
		if (finished || !workday) return;
		const id = window.setTimeout(() => setDone((n) => n + 1), STEP_DELAY_MS);
		return () => window.clearTimeout(id);
	}, [done, finished, workday]);

	function start() {
		if (!workday) return;
		startWorkday({ deliveriesToday: workday.deliveriesToday, yellowUsed: workday.yellowUsed });
		navigate('F06', { replace: true });
	}

	return (
		<ScreenFrame
			footer={
				<Button variant="primary" block onClick={start} disabled={!finished}>
					Empezar jornada
				</Button>
			}
		>
			<h1 className="text-title">Preparando tu jornada</h1>
			<div
				role="progressbar"
				aria-label="Preparando tu jornada"
				aria-valuemin={0}
				aria-valuemax={steps.length}
				aria-valuenow={done}
				className="h-2.5 overflow-hidden rounded-pill bg-tint-strong"
			>
				<div className={cn('h-full rounded-pill bg-brand-ink transition-all duration-500', progressWidth[done])} />
			</div>
			<ul className="flex flex-col gap-3" aria-live="polite">
				{steps.map((step, index) => {
					const ready = index < done;
					return (
						<li
							key={step}
							className={cn(
								'flex min-h-12 items-center gap-3 rounded-md px-4 py-3 text-label font-normal',
								ready ? 'bg-tint ring-2 ring-brand-blue ring-inset' : 'bg-surface text-text-muted shadow-soft',
							)}
						>
							<span
								aria-hidden
								className={cn(
									'flex size-5.5 shrink-0 items-center justify-center rounded-[6px]',
									ready ? 'bg-brand-blue text-surface' : 'border-[1.5px] border-border-strong',
								)}
							>
								{ready && <Check className="size-4" />}
							</span>
							<span>
								{step}
								<span className="sr-only">{ready ? ' · listo' : ' · pendiente'}</span>
							</span>
						</li>
					);
				})}
			</ul>
			{workday && (
				<InfoCard title={`${workday.point.name} · ${workday.point.entity}`}>
					Hoy entregas: {workday.support.name} · {workday.quantityPerPerson} por persona
				</InfoCard>
			)}
			<p className="text-help text-text-muted">Con esto el semáforo funciona aunque no haya señal.</p>
		</ScreenFrame>
	);
}
