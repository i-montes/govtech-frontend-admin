import { Plus } from 'lucide-react';

import { useEffect } from 'react';

import { Button } from '@/components/veridia/button';
import { Callout } from '@/components/veridia/callout';
import { HeroCard, HeroKicker } from '@/components/veridia/hero-card';
import { StatusIcon, type Status } from '@/components/veridia/status-icon';
import { cn } from '@/lib/utils';
import { getTodaySupport, getWorkday } from '../../data';
import { useFuncionarioStore } from '../../store';
import { ScreenFrame } from '../screen-frame';

const legend: ReadonlyArray<{ status: Status; name: string; text: string; color: string }> = [
	{ status: 'ok', name: 'Verde', text: 'Se puede entregar', color: 'text-ok' },
	{ status: 'warn', name: 'Amarillo', text: 'Hay una duda: se entrega con alerta y lo revisa la veeduría', color: 'text-warn' },
	{ status: 'stop', name: 'Rojo', text: 'Ya tiene un apoyo incompatible: no se entrega', color: 'text-stop' },
	{ status: 'none', name: 'Sin historial', text: 'No está en ninguna lista: se prerregistra', color: 'text-none-fg' },
];

function twoDigits(value: number): string {
	return String(value).padStart(2, '0');
}

/** F06 · Inicio de jornada. */
export function WorkdayScreen() {
	const deliveriesToday = useFuncionarioStore((s) => s.deliveriesToday);
	const notice = useFuncionarioStore((s) => s.notice);
	const clearNotice = useFuncionarioStore((s) => s.clearNotice);
	const pendingCount = useFuncionarioStore((s) => s.pending.length);
	const yellowUsed = useFuncionarioStore((s) => s.yellowUsed);
	const navigate = useFuncionarioStore((s) => s.navigate);
	const lock = useFuncionarioStore((s) => s.lock);
	const { point, yellowCap } = getWorkday();

	// El aviso se ve una vez: se borra al salir de la jornada.
	useEffect(() => clearNotice, [clearNotice]);
	const support = getTodaySupport();

	return (
		<ScreenFrame
			footer={
				<div className="grid grid-cols-2 gap-2.5">
					<Button onClick={lock}>Bloquear app</Button>
					<Button onClick={() => navigate('F19')}>Terminar jornada</Button>
				</div>
			}
		>
			<span className="text-label font-normal text-text-muted">
				{point.name} · {point.entity}
			</span>
			<h1 className="text-title">Hoy entregas: {support.name}</h1>
			{notice && (
				<Callout variant="info">
					<span role="status">{notice}</span>
				</Callout>
			)}

			<HeroCard onClick={() => navigate('F07')} className="flex-row items-center justify-between py-5.5 pr-5.5">
				<span className="flex flex-col gap-0.5">
					<HeroKicker>Siguiente persona</HeroKicker>
					<span className="text-[24px] leading-tight font-semibold">Nueva entrega</span>
				</span>
				<span className="inline-flex size-13 shrink-0 items-center justify-center rounded-pill bg-surface text-brand-ink">
					<Plus aria-hidden className="size-6" />
				</span>
			</HeroCard>

			<div className="grid grid-cols-2 gap-2">
				<div className="flex flex-col gap-0.5 rounded-md bg-surface px-3 py-2.5 shadow-soft">
					<strong className="text-status-title tabular-nums">{twoDigits(deliveriesToday)}</strong>
					<span className="text-caption font-normal text-text-muted">Entregas hoy</span>
				</div>
				<button
					type="button"
					onClick={() => navigate('F18')}
					className="flex flex-col gap-0.5 rounded-md bg-surface px-3 py-2.5 text-left shadow-soft"
				>
					<strong className="text-status-title tabular-nums">{twoDigits(pendingCount)}</strong>
					<span className="text-caption font-normal text-text-muted">Por enviar</span>
				</button>
			</div>

			<div className="flex flex-col gap-2 rounded-md bg-warn-bg px-4 py-3">
				<div className="flex justify-between text-help text-text">
					<strong className="font-semibold">Tope de amarillos: {yellowCap} al día</strong>
					<span>
						Usados {yellowUsed} de {yellowCap}
					</span>
				</div>
				<div className="flex gap-1.5" aria-hidden>
					{Array.from({ length: yellowCap }, (_, index) => (
						<span key={index} className={cn('h-2 flex-1 rounded-sm', index < yellowUsed ? 'bg-warn' : 'bg-surface')} />
					))}
				</div>
			</div>

			<section className="flex flex-col gap-2.5 rounded-lg bg-surface px-4.5 py-4 shadow-soft">
				<h2 className="text-label">Cómo leer el semáforo</h2>
				<ul className="flex flex-col gap-2.5">
					{legend.map((item) => (
						<li key={item.status} className="flex items-center gap-2.5">
							<StatusIcon status={item.status} className="size-5.5" />
							<span className="text-help leading-snug">
								<strong className={cn('font-semibold', item.color)}>{item.name}</strong> · {item.text}
							</span>
						</li>
					))}
				</ul>
			</section>
		</ScreenFrame>
	);
}
