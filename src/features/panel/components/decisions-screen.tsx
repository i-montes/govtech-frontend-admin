import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Badge, type BadgeVariant } from '@/components/veridia/badge';
import { Button } from '@/components/veridia/button';
import { Callout } from '@/components/veridia/callout';
import { DataTable } from '@/components/veridia/data-table';
import { PageHeader } from '@/components/veridia/desktop-shell';
import { TextAreaField } from '@/components/veridia/field';
import { Stat } from '@/components/veridia/stat';
import { currentSearch } from '@/lib/navigation';
import type { DecisionStatus, DuplicateDecisionReview } from '@/mocks/panel-watchdog';
import { formatCount } from '../format';
import {
	DECISIONS_PATH,
	alertOnDecision,
	decisionCounts,
	decisionPath,
	getDecision,
	listDecisions,
	validateDecision,
} from '../watchdog';
import { RecordCard } from './duplicate-screen';
import { InboxHeader } from './inbox-screen';

const decisionBadge: Record<DecisionStatus, { variant: BadgeVariant; label: string }> = {
	sample: { variant: 'ink', label: 'En muestra' },
	validated: { variant: 'ok', label: 'Validada' },
	alert: { variant: 'stop', label: 'Alerta abierta' },
};

const decidedText = (merged: boolean) => (merged ? 'Es la misma persona · unificado' : 'No es la misma persona');

/** V3 · Decisiones de duplicados. */
export function DecisionsScreen() {
	const [decisions] = useState(listDecisions);
	const counts = decisionCounts();

	return (
		<>
			<InboxHeader current={DECISIONS_PATH} />
			<p className="text-label font-normal text-text-muted">
				Cada semana el sistema elige al azar una muestra de las decisiones que tomaron los admins en revisión humana.
			</p>
			<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
				<Stat value={formatCount(counts.month)} label="Decisiones este mes" />
				<Stat action value={formatCount(counts.inSample)} label="En la muestra sin revisar" />
				<Stat value={formatCount(counts.reviewed)} label="Revisadas" />
			</div>
			<DataTable<DuplicateDecisionReview>
				caption="Decisiones de duplicados de todas las entidades"
				rows={decisions}
				getRowKey={(d) => d.code}
				columns={[
					{
						header: 'Decisión',
						rowHeader: true,
						cell: (d) =>
							d.caseCode ? (
								<a href={decisionPath(d.code)} className="text-brand-blue underline-offset-2 hover:underline">
									{d.code}
								</a>
							) : (
								d.code
							),
					},
					{ header: 'Entidad', cell: (d) => d.entity },
					{ header: 'Admin', cell: (d) => d.admin },
					{ header: 'Qué decidió', cell: (d) => decidedText(d.merged) },
					{
						header: 'Estado',
						cell: (d) => <Badge variant={decisionBadge[d.status].variant}>{decisionBadge[d.status].label}</Badge>,
					},
				]}
			/>
		</>
	);
}

const MIN_NOTE = 10;
const noteSchema = z.object({
	note: z.string().trim().min(MIN_NOTE, `Escribe qué revisaste (mínimo ${MIN_NOTE} caracteres)`),
});
type NoteInput = z.input<typeof noteSchema>;

const reviewResult: Record<'validated' | 'alert', string> = {
	validated: 'Validaste la decisión.',
	alert: 'Abriste una alerta. La entidad debe responderla.',
};

/** V4 · Revisar una decisión de la muestra. */
export function DecisionReviewScreen() {
	const [code] = useState(() => new URLSearchParams(currentSearch()).get('codigo') ?? '');
	const [decision, setDecision] = useState(() => getDecision(code));
	const form = useForm<NoteInput>({ resolver: zodResolver(noteSchema), defaultValues: { note: '' } });
	const back = { label: 'Decisiones de duplicados', href: DECISIONS_PATH };

	if (!decision) return <PageHeader title="No encontramos esa decisión" back={back} />;
	const { duplicate } = decision;

	function act(action: 'validated' | 'alert') {
		return form.handleSubmit((values) => {
			const note = values.note.trim();
			if (action === 'validated') validateDecision(code, note);
			else alertOnDecision(code, note);
			setDecision(getDecision(code));
		});
	}

	return (
		<>
			<PageHeader
				back={back}
				title={`${decision.code} · Posible duplicado, certeza media`}
				description={`Temis: ${duplicate.percent}% · ${duplicate.matchDetail} · decidió el admin ${decision.admin} de la ${decision.entity}`}
			/>
			<div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
				<div className="flex min-w-0 flex-1 flex-col gap-6">
					<div className="flex flex-col gap-4 sm:flex-row sm:items-start">
						<RecordCard title={`Registro A · ${decision.entity}`} record={duplicate.ours} withName={false} />
						<RecordCard title={`Registro B · ${duplicate.matchesWith}`} record={duplicate.theirs} withName={false} />
					</div>
					<div className="flex flex-col gap-1 px-4">
						<p className="text-label font-semibold">
							Decisión del admin: {decision.merged ? 'es la misma persona' : 'no es la misma persona'}
						</p>
						<p className="text-label font-normal text-text-muted">“{decision.reason}”</p>
					</div>
				</div>

				<section
					aria-labelledby="decision-correcta"
					className="flex w-full shrink-0 flex-col gap-4 rounded-xl bg-surface p-6 shadow-soft lg:w-panel"
				>
					<h2 id="decision-correcta" className="text-status-title">
						¿La decisión fue correcta?
					</h2>
					{decision.review ? (
						<Callout variant="info">
							<span role="status" className="font-semibold">
								{reviewResult[decision.review.status]}
							</span>
							<span>“{decision.review.note}”</span>
						</Callout>
					) : (
						<form noValidate onSubmit={act('validated')} className="flex flex-col gap-4">
							<TextAreaField
								label="Nota de la veeduría"
								placeholder="Qué revisaste"
								error={form.formState.errors.note?.message}
								{...form.register('note')}
							/>
							<Button type="submit" variant="ink" block>
								Validar decisión
							</Button>
							<Button type="button" variant="ghost" block onClick={act('alert')}>
								Abrir alerta sobre esta decisión
							</Button>
						</form>
					)}
					<p className="text-caption font-normal text-text-muted">
						La veeduría no cambia la decisión: si no está de acuerdo, abre una alerta que la entidad debe responder.
					</p>
				</section>
			</div>
		</>
	);
}
