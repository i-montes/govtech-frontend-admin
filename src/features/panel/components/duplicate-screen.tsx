import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Button } from '@/components/veridia/button';
import { Callout } from '@/components/veridia/callout';
import { PageHeader } from '@/components/veridia/desktop-shell';
import { TextAreaField } from '@/components/veridia/field';
import { Segmented } from '@/components/veridia/segmented';
import { currentSearch, navigateTo } from '@/lib/navigation';
import type { PersonRecord } from '@/mocks/panel-list';
import { decideDuplicate, getReviewable, loadList, type DuplicateDecision } from '../list';
import { loadPanelSession } from '../session';
import { LIST_PATH } from './list-screen';

const MIN_REASON = 10;

const decisionSchema = z.object({
	decision: z.enum(['distinct', 'merge']),
	reason: z.string().trim().min(MIN_REASON, `Escribe el motivo de tu decisión (mínimo ${MIN_REASON} caracteres)`),
});
type DecisionInput = z.input<typeof decisionSchema>;

const decisionLabel: Record<DuplicateDecision, string> = {
	distinct: 'No, son distintas',
	merge: 'Sí, unificar',
};

/** Registro enmascarado de un posible duplicado (A1a, V4). La veeduría no ve el nombre. */
export function RecordCard({ title, record, withName = true }: { title: string; record: PersonRecord; withName?: boolean }) {
	const rows: Array<[string, string]> = [
		['Documento', record.document],
		...(withName ? [['Nombre', record.name] as [string, string]] : []),
		['Celular', record.phone],
		['Zona', record.zone],
		['Apoyos', record.supports],
	];
	return (
		<section className="flex min-w-0 flex-1 flex-col gap-3 rounded-xl bg-surface p-5 shadow-soft">
			<h2 className="text-heading">{title}</h2>
			<dl className="flex flex-col gap-2.5">
				{rows.map(([label, value]) => (
					<div key={label} className="flex justify-between gap-4 text-label">
						<dt className="font-normal text-text-muted">{label}</dt>
						<dd className="text-right">{value}</dd>
					</div>
				))}
			</dl>
		</section>
	);
}

/** A1a · Revisar posible duplicado. */
export function DuplicateScreen() {
	const [code] = useState(() => new URLSearchParams(currentSearch()).get('codigo') ?? '');
	const item = getReviewable(code);
	const decided = loadList().decisions[code];
	const entity = loadPanelSession()?.user.entity?.name ?? 'tu entidad';
	const form = useForm<DecisionInput>({
		resolver: zodResolver(decisionSchema),
		defaultValues: { decision: 'distinct', reason: '' },
	});
	const back = { label: 'Cargar lista', href: LIST_PATH };

	if (!item) return <PageHeader title="No encontramos ese posible duplicado" back={back} />;

	function onSubmit(values: DecisionInput) {
		decideDuplicate(code, values.decision, values.reason.trim());
		navigateTo(LIST_PATH);
	}

	return (
		<>
			<PageHeader
				back={back}
				title={`${item.code} · Posible duplicado, certeza media`}
				description={`Temis: ${item.percent}% · ${item.matchDetail}. Decide si son la misma persona.`}
			/>
			<div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
				<div className="flex min-w-0 flex-1 flex-col gap-4 sm:flex-row sm:items-start">
					<RecordCard title={`Tu lista · ${entity}`} record={item.ours} />
					<RecordCard title={`Ya registrado · ${item.matchesWith}`} record={item.theirs} />
				</div>

				<section
					aria-labelledby="misma-persona"
					className="flex w-full shrink-0 flex-col gap-4 rounded-xl bg-surface p-6 shadow-soft lg:w-panel"
				>
					<h2 id="misma-persona" className="text-status-title">
						¿Son la misma persona?
					</h2>
					{decided ? (
						<Callout variant="info">
							Ya decidiste: {decisionLabel[decided.decision]}. Motivo: “{decided.reason}”
						</Callout>
					) : (
						<form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
							<div className="flex flex-col gap-2">
								<span aria-hidden className="text-label font-medium">
									Decisión
								</span>
								<Controller
									control={form.control}
									name="decision"
									render={({ field }) => (
										<Segmented<DuplicateDecision>
											label="Decisión"
											value={field.value}
											onValueChange={field.onChange}
											options={[
												{ value: 'distinct', label: decisionLabel.distinct },
												{ value: 'merge', label: decisionLabel.merge },
											]}
										/>
									)}
								/>
							</div>
							<TextAreaField
								label="Motivo"
								placeholder="Ej. familiares que comparten celular; cada uno tiene su puesto"
								error={form.formState.errors.reason?.message}
								{...form.register('reason')}
							/>
							<Button type="submit" variant="ink" block>
								Guardar decisión
							</Button>
						</form>
					)}
					<p className="text-caption font-normal text-text-muted">
						Tu decisión queda firmada en la bitácora. La veeduría revisa una muestra al azar.
					</p>
				</section>
			</div>
		</>
	);
}
