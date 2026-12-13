import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Button } from '@/components/veridia/button';
import { Callout } from '@/components/veridia/callout';
import { DataTable } from '@/components/veridia/data-table';
import { PageHeader } from '@/components/veridia/desktop-shell';
import { TextAreaField } from '@/components/veridia/field';
import { Timeline } from '@/components/veridia/timeline';
import { currentSearch } from '@/lib/navigation';
import { deliveryCase } from '@/mocks/panel-oversight';
import { auditCase, caseTimeline, getAlert, requestMoreInfo, viewPersonalData } from '../oversight';
import { INBOX_PATH } from './inbox-screen';

const MIN_NOTE = 10;
export const noteSchema = z.object({
	note: z.string().trim().min(MIN_NOTE, `Escribe la nota de auditoría (mínimo ${MIN_NOTE} caracteres)`),
});
type NoteInput = z.input<typeof noteSchema>;

const reasonSchema = z.object({
	reason: z.string().trim().min(MIN_NOTE, `Escribe para qué necesitas los datos (mínimo ${MIN_NOTE} caracteres)`),
});
type ReasonInput = z.input<typeof reasonSchema>;

type Merchant = (typeof deliveryCase)['merchant'];

/** Datos ocultos; se piden con un motivo que queda en la bitácora. */
function PersonalData({ code }: { code: string }) {
	const [asking, setAsking] = useState(false);
	const [merchant, setMerchant] = useState<Merchant | null>(null);
	const form = useForm<ReasonInput>({ resolver: zodResolver(reasonSchema), defaultValues: { reason: '' } });

	if (merchant) {
		return (
			<Callout variant="info">
				<span className="font-semibold">Datos del comerciante · tu consulta quedó en la bitácora</span>
				<span>
					{merchant.name} · {merchant.document} · {merchant.phone}
				</span>
			</Callout>
		);
	}

	if (asking) {
		return (
			<form
				noValidate
				onSubmit={form.handleSubmit((values) => setMerchant(viewPersonalData(code, values.reason.trim())))}
				className="flex flex-col gap-3 rounded-lg border-[1.5px] border-dashed border-border-strong p-4"
			>
				<TextAreaField
					label="Motivo para ver los datos"
					placeholder="Ej. confirmar el celular del comerciante"
					error={form.formState.errors.reason?.message}
					{...form.register('reason')}
				/>
				<div className="flex gap-3">
					<Button type="submit" variant="ink">
						Ver datos
					</Button>
					<Button type="button" variant="ghost" onClick={() => setAsking(false)}>
						Cancelar
					</Button>
				</div>
			</form>
		);
	}

	return (
		<div className="flex flex-col items-start gap-3 rounded-lg border-[1.5px] border-dashed border-border-strong px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
			<p className="text-help text-text-muted">
				Los datos personales están ocultos. Si el caso lo exige, pide verlos con un motivo: queda en la bitácora.
			</p>
			<Button variant="ghost" size="sm" className="shrink-0" onClick={() => setAsking(true)}>
				Ver datos del comerciante
			</Button>
		</div>
	);
}

/** V2 · Entrega o pago no reconocido. */
export function CaseScreen() {
	const [code] = useState(() => new URLSearchParams(currentSearch()).get('codigo') ?? '');
	const [alert, setAlert] = useState(() => getAlert(code));
	const [timeline, setTimeline] = useState(() => caseTimeline(code));
	const [result, setResult] = useState<string | null>(null);
	const form = useForm<NoteInput>({ resolver: zodResolver(noteSchema), defaultValues: { note: '' } });
	const back = { label: 'Bandeja', href: INBOX_PATH };

	if (!alert || alert.detail !== 'case') return <PageHeader title="No encontramos ese caso" back={back} />;

	function act(action: 'audit' | 'more-info') {
		return form.handleSubmit((values) => {
			const note = values.note.trim();
			if (action === 'audit') auditCase(code, note);
			else requestMoreInfo(code, note);
			setTimeline(caseTimeline(code));
			setAlert(getAlert(code));
			setResult(action === 'audit' ? 'Cerraste el caso como auditado.' : 'Pediste más información a la entidad.');
			form.reset();
		});
	}

	return (
		<>
			<PageHeader back={back} title={`${deliveryCase.code} · ${deliveryCase.title}`} description={deliveryCase.context} />
			<div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
				<div className="flex min-w-0 flex-1 flex-col gap-5">
					<h2 className="text-heading">Línea de tiempo</h2>
					<Timeline events={timeline} />
					<h2 className="text-heading">Datos del caso</h2>
					<DataTable
						caption="Datos del caso"
						rows={deliveryCase.facts}
						getRowKey={(f) => f.field}
						columns={[
							{ header: 'Campo', rowHeader: true, cell: (f) => f.field },
							{ header: 'Valor', cell: (f) => f.value },
						]}
					/>
					<PersonalData code={code} />
				</div>

				<section
					aria-labelledby="decision-veeduria"
					className="flex w-full shrink-0 flex-col gap-4 rounded-xl bg-surface p-6 shadow-soft lg:w-panel"
				>
					<h2 id="decision-veeduria" className="text-status-title">
						Decisión de la veeduría
					</h2>
					{result && (
						<Callout variant="info">
							<span role="status">{result}</span>
						</Callout>
					)}
					{alert.status === 'audited' ? (
						!result && <Callout variant="info">Este caso ya está cerrado como auditado.</Callout>
					) : (
						<form noValidate onSubmit={act('audit')} className="flex flex-col gap-4">
							<TextAreaField
								label="Nota de auditoría"
								placeholder="Qué revisaste y qué concluyes"
								error={form.formState.errors.note?.message}
								{...form.register('note')}
							/>
							<Button type="submit" variant="ink" block>
								Cerrar como auditada
							</Button>
							<Button type="button" variant="ghost" block onClick={act('more-info')}>
								Pedir más información a la entidad
							</Button>
						</form>
					)}
					<p className="text-caption font-normal text-text-muted">
						La veeduría no edita entregas ni respuestas. Su decisión queda pública en el conteo agregado.
					</p>
				</section>
			</div>
		</>
	);
}
