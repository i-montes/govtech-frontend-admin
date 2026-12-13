import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Badge, type BadgeVariant } from '@/components/veridia/badge';
import { Button } from '@/components/veridia/button';
import { Callout } from '@/components/veridia/callout';
import { DataTable } from '@/components/veridia/data-table';
import { PageHeader } from '@/components/veridia/desktop-shell';
import { TextAreaField } from '@/components/veridia/field';
import { OptionList } from '@/components/veridia/option';
import { Stat } from '@/components/veridia/stat';
import { currentSearch, navigateTo } from '@/lib/navigation';
import type { CallStatus, SampleDelivery } from '@/mocks/panel-watchdog';
import { formatCount } from '../format';
import {
	SAMPLE_PATH,
	callPath,
	canCall,
	getSampleDelivery,
	listSample,
	sampleCounts,
	saveCall,
	type CallResult,
} from '../watchdog';
import { INBOX_PATH, InboxHeader } from './inbox-screen';

const callBadge: Record<CallStatus, { variant: BadgeVariant; label: string }> = {
	pending: { variant: 'warn', label: 'Pendiente' },
	confirmed: { variant: 'ok', label: 'Confirmó' },
	no_answer: { variant: 'none', label: 'No contestó' },
	mismatch: { variant: 'stop', label: 'No coincide' },
};

function action(delivery: SampleDelivery) {
	const link = (href: string, label: string, name: string) => (
		<a href={href} aria-label={name} className="font-semibold text-brand-blue hover:underline hover:underline-offset-4">
			{label}
		</a>
	);
	if (delivery.status === 'pending') return link(callPath(delivery.code), 'Llamar', `Llamar · ${delivery.code}`);
	if (delivery.status === 'no_answer') return link(callPath(delivery.code), 'Reintentar', `Reintentar · ${delivery.code}`);
	if (delivery.status === 'mismatch') return link(INBOX_PATH, 'Ver alerta', `Ver alerta · ${delivery.code}`);
	return '—';
}

/** V5 · Muestra de entregas para llamar. */
export function SampleScreen() {
	const [sample] = useState(listSample);
	const counts = sampleCounts();

	return (
		<>
			<InboxHeader current={SAMPLE_PATH} />
			<p className="text-label font-normal text-text-muted">
				Cada semana el sistema elige al azar una muestra de entregas confirmadas. La veeduría llama al comerciante para
				comprobar que la entrega fue real.
			</p>
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
				<Stat value={formatCount(counts.inSample)} label="En la muestra" />
				<Stat value={formatCount(counts.calls)} label="Llamadas hechas" />
				<Stat action value={formatCount(counts.mismatch)} label="No coinciden" />
			</div>
			<DataTable<SampleDelivery>
				caption="Muestra de entregas para llamar"
				rows={sample}
				getRowKey={(d) => d.code}
				columns={[
					{ header: 'Entrega', rowHeader: true, cell: (d) => d.code },
					{ header: 'Apoyo · entidad', cell: (d) => `${d.support} · ${d.entity}` },
					{ header: 'Fecha', cell: (d) => d.date },
					{ header: 'Celular', cell: (d) => d.phone },
					{
						header: 'Estado',
						cell: (d) => <Badge variant={callBadge[d.status].variant}>{callBadge[d.status].label}</Badge>,
					},
					{ header: 'Acción', cell: action },
				]}
			/>
		</>
	);
}

const resultOptions: Array<{ value: CallResult; label: string }> = [
	{ value: 'confirmed', label: 'Confirmó la entrega' },
	{ value: 'not_received', label: 'Dice que no la recibió' },
	{ value: 'asked_payment', label: 'Le pidieron algo a cambio' },
	{ value: 'no_answer', label: 'No contestó' },
];

const callSchema = z.object({
	result: z.enum(['confirmed', 'not_received', 'asked_payment', 'no_answer']),
	note: z.string().trim().max(500),
});
type CallInput = z.input<typeof callSchema>;

/** "un mercado", "un kit de trabajo", "un apoyo en dinero". */
function supportPhrase(support: string) {
	if (support === 'Dinero') return 'un apoyo en dinero';
	return `un ${support.toLowerCase()}`;
}

/** V6 · Registrar llamada. */
export function CallScreen() {
	const [code] = useState(() => new URLSearchParams(currentSearch()).get('codigo') ?? '');
	const delivery = getSampleDelivery(code);
	const form = useForm<CallInput>({ resolver: zodResolver(callSchema), defaultValues: { result: 'confirmed', note: '' } });
	const back = { label: 'Muestra para llamar', href: SAMPLE_PATH };

	if (!delivery) return <PageHeader title="No encontramos esa entrega" back={back} />;

	const script = [
		'Preséntate: “Le llamo de la veeduría que revisa los apoyos del sismo. No le voy a pedir datos personales.”',
		`Pregunta: “¿Recibió ${supportPhrase(delivery.support)} de la ${delivery.entity} el ${delivery.longDate}?”`,
		'Pregunta: “¿Alguien le pidió algo a cambio?”',
		'Agradece y explica que puede reportar por WhatsApp en cualquier momento.',
	];

	function onSubmit(values: CallInput) {
		saveCall(code, values.result, values.note.trim());
		navigateTo(SAMPLE_PATH);
	}

	return (
		<>
			<PageHeader
				back={back}
				title={`Llamada · ${delivery.code}`}
				description={`${delivery.support} · ${delivery.entity} · ${delivery.point} · ${delivery.date} · celular ${delivery.phone}`}
			/>
			<div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
				<div className="flex min-w-0 flex-1 flex-col gap-4">
					<h2 className="text-heading">Guion de la llamada</h2>
					<ol className="flex flex-col gap-4">
						{script.map((step, index) => (
							<li key={index} className="flex items-start gap-4 text-body">
								<span
									aria-hidden
									className="flex size-7 shrink-0 items-center justify-center rounded-pill bg-tint text-caption font-semibold"
								>
									{index + 1}
								</span>
								<span>{step}</span>
							</li>
						))}
					</ol>
				</div>

				<section
					aria-labelledby="resultado-llamada"
					className="flex w-full shrink-0 flex-col gap-4 rounded-xl bg-surface p-6 shadow-soft lg:w-panel"
				>
					<h2 id="resultado-llamada" className="text-status-title">
						Resultado
					</h2>
					{canCall(delivery) ? (
						<form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
							<Controller
								control={form.control}
								name="result"
								render={({ field }) => (
									<OptionList<CallResult>
										label="Resultado de la llamada"
										value={field.value}
										onValueChange={field.onChange}
										options={resultOptions}
									/>
								)}
							/>
							<TextAreaField label="Nota" placeholder="Opcional" {...form.register('note')} />
							<Button type="submit" variant="ink" block>
								Guardar resultado
							</Button>
						</form>
					) : (
						<Callout variant="info">Esta entrega ya tiene resultado: {callBadge[delivery.status].label.toLowerCase()}.</Callout>
					)}
					<p className="text-caption font-normal text-text-muted">
						Si no confirma, se abre una alerta para la entidad automáticamente.
					</p>
				</section>
			</div>
		</>
	);
}
