import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Badge } from '@/components/veridia/badge';
import { Button, TextLink } from '@/components/veridia/button';
import { Callout } from '@/components/veridia/callout';
import { DataTable } from '@/components/veridia/data-table';
import { PageHeader } from '@/components/veridia/desktop-shell';
import { TextAreaField } from '@/components/veridia/field';
import { Stat } from '@/components/veridia/stat';
import { cn } from '@/lib/utils';
import type { OversightAlert } from '@/mocks/panel-oversight';
import { formatCount } from '../format';
import { entityAlertCounts, entityAlerts, entityResponse, respondToAlert } from '../oversight';
import { statusBadge } from './inbox-screen';

export const ENTITY_ALERTS_PATH = '/panel/entidad/alertas';

const MIN_RESPONSE = 10;
const responseSchema = z.object({
	response: z.string().trim().min(MIN_RESPONSE, `Escribe tu respuesta (mínimo ${MIN_RESPONSE} caracteres)`),
});
type ResponseInput = z.input<typeof responseSchema>;

const afterResponse: Record<'answered' | 'audited', string> = {
	answered: 'La veeduría la está revisando.',
	audited: 'La veeduría la auditó y la cerró.',
};

function AlertPanel({ alert, onAnswered }: { alert: OversightAlert; onAnswered: () => void }) {
	const form = useForm<ResponseInput>({ resolver: zodResolver(responseSchema), defaultValues: { response: '' } });
	const response = entityResponse(alert.code);

	return (
		<section
			aria-labelledby="alerta-elegida"
			className="flex w-full shrink-0 flex-col gap-4 rounded-xl bg-surface p-6 shadow-soft lg:w-panel"
		>
			<p className="text-caption font-semibold tracking-wide text-text-muted uppercase">
				{alert.code} · {statusBadge[alert.status].label}
			</p>
			<h2 id="alerta-elegida" className="text-status-title">
				{alert.kind}
			</h2>
			{alert.summary && (
				<div className="flex flex-col gap-1 rounded-md bg-tint px-3.5 py-3 text-label font-normal">
					<span>{alert.summary.context}</span>
					<span className="text-text-muted">{alert.summary.detail}</span>
				</div>
			)}
			{alert.fix && alert.status === 'open' && (
				<TextLink href={alert.fix.href} className="w-fit text-label">
					{alert.fix.label}
				</TextLink>
			)}
			{alert.status === 'open' ? (
				<form
					noValidate
					onSubmit={form.handleSubmit((values) => {
						respondToAlert(alert.code, values.response.trim());
						onAnswered();
					})}
					className="flex flex-col gap-4"
				>
					<TextAreaField
						label="Tu respuesta"
						placeholder="Escribe qué pasó y qué vas a hacer"
						error={form.formState.errors.response?.message}
						{...form.register('response')}
					/>
					<Button type="submit" variant="primary" block>
						Enviar respuesta
					</Button>
				</form>
			) : (
				<div className="flex flex-col gap-1 text-label font-normal">
					<span className="font-semibold">Tu respuesta</span>
					{response && <span>“{response}”</span>}
					<span className="text-text-muted">{afterResponse[alert.status]}</span>
				</div>
			)}
			<p className="text-caption font-normal text-text-muted">
				No puedes editar, borrar ni cerrar la alerta. Tu respuesta queda registrada en la bitácora.
			</p>
		</section>
	);
}

/** A6 · Alertas de tu entidad. */
export function EntityAlertsScreen() {
	const [alerts, setAlerts] = useState(entityAlerts);
	const [selected, setSelected] = useState(() => (alerts.find((a) => a.status === 'open') ?? alerts[0])?.code ?? null);
	const [sent, setSent] = useState<string | null>(null);
	const counts = entityAlertCounts();
	const current = alerts.find((a) => a.code === selected) ?? null;

	return (
		<div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
			<div className="flex min-w-0 flex-1 flex-col gap-5">
				<PageHeader title="Alertas de tu entidad" description="Responde cada alerta. La veeduría la audita y la cierra." />
				{sent && (
					<Callout variant="info">
						<span role="status">Enviaste la respuesta a {sent}. La veeduría la revisa.</span>
					</Callout>
				)}
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
					<Stat action value={formatCount(counts.open)} label="Abiertas" />
					<Stat value={formatCount(counts.answered)} label="Respondidas" />
					<Stat value={formatCount(counts.audited)} label="Auditadas" />
				</div>
				<DataTable<OversightAlert>
					caption="Alertas de tu entidad"
					rows={alerts}
					getRowKey={(a) => a.code}
					columns={[
						{
							header: 'Código',
							rowHeader: true,
							cell: (a) => (
								<button
									type="button"
									aria-label={`Ver alerta ${a.code}`}
									aria-pressed={a.code === selected}
									onClick={() => setSelected(a.code)}
									className={cn(
										'min-h-11 font-semibold hover:underline hover:underline-offset-4',
										a.code === selected && 'text-brand-blue',
									)}
								>
									{a.code}
								</button>
							),
						},
						{
							header: 'Tipo',
							cell: (a) =>
								a.fix && a.status === 'open' ? (
									<a href={a.fix.href} className="font-semibold text-brand-blue hover:underline">
										{a.type}
									</a>
								) : (
									a.type
								),
						},
						{ header: 'Fecha', cell: (a) => a.date },
						{
							header: 'Estado',
							cell: (a) => <Badge variant={statusBadge[a.status].variant}>{statusBadge[a.status].label}</Badge>,
						},
					]}
				/>
				<p className="text-label font-normal text-text-muted">
					Las denuncias de "Me pidieron algo a cambio" van solo a la veeduría y no aparecen aquí.
				</p>
			</div>
			{current && (
				<AlertPanel
					key={current.code}
					alert={current}
					onAnswered={() => {
						setAlerts(entityAlerts());
						setSent(current.code);
					}}
				/>
			)}
		</div>
	);
}
