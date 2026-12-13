import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Button } from '@/components/veridia/button';
import { Callout } from '@/components/veridia/callout';
import { DataTable } from '@/components/veridia/data-table';
import { PageHeader } from '@/components/veridia/desktop-shell';
import { TextAreaField } from '@/components/veridia/field';
import { Segmented } from '@/components/veridia/segmented';
import { currentSearch } from '@/lib/navigation';
import { chargeCase } from '@/mocks/panel-oversight';
import { chargeActionFor, getAlert, saveChargeAction, type ChargeAction } from '../oversight';
import { noteSchema } from './case-screen';
import { INBOX_PATH } from './inbox-screen';

const formSchema = noteSchema.extend({ action: z.enum(['contact', 'refer']) });
type FormInput = z.input<typeof formSchema>;

const actionLabel: Record<ChargeAction, string> = {
	contact: 'Contactar al comerciante',
	refer: 'Remitir a control',
};

/** V2b · Posible cobro indebido. Solo la veeduría: la entidad no sabe que existe. */
export function ChargeScreen() {
	const [code] = useState(() => new URLSearchParams(currentSearch()).get('codigo') ?? '');
	const [saved, setSaved] = useState(() => chargeActionFor(code));
	const alert = getAlert(code);
	const form = useForm<FormInput>({
		resolver: zodResolver(formSchema),
		defaultValues: { action: 'contact', note: '' },
	});
	const back = { label: 'Bandeja', href: INBOX_PATH };

	if (!alert || alert.detail !== 'charge') return <PageHeader title="No encontramos ese caso" back={back} />;

	function onSubmit(values: FormInput) {
		saveChargeAction(code, values.action, values.note.trim());
		setSaved(chargeActionFor(code));
	}

	return (
		<>
			<PageHeader back={back} title={`${chargeCase.code} · ${chargeCase.title}`} description={chargeCase.context} />
			<div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
				<div className="flex min-w-0 flex-1 flex-col gap-5">
					<Callout variant="rule">
						<span className="font-semibold">Solo la ve la veeduría.</span>
						<span>La entidad no sabe que existe esta denuncia, para proteger al comerciante.</span>
					</Callout>
					<h2 className="text-heading">Lo que reportó</h2>
					<div className="flex flex-col gap-2 px-4">
						<p className="text-body">{chargeCase.report}</p>
						<p className="text-label font-normal text-text-muted">{chargeCase.voiceNote}</p>
					</div>
					<h2 className="text-heading">Patrón en el mismo punto</h2>
					<DataTable
						caption="Entregas y denuncias de los funcionarios del mismo punto"
						rows={chargeCase.pattern}
						getRowKey={(p) => p.officer}
						columns={[
							{ header: 'Funcionario', rowHeader: true, cell: (p) => p.officer },
							{ header: 'Entregas', numeric: true, cell: (p) => p.deliveries },
							{ header: 'Denuncias de cobro', numeric: true, cell: (p) => p.chargeReports },
							{ header: '“No lo recibí”', numeric: true, cell: (p) => p.notReceived },
						]}
					/>
				</div>

				<section
					aria-labelledby="que-hace"
					className="flex w-full shrink-0 flex-col gap-4 rounded-xl bg-surface p-6 shadow-soft lg:w-panel"
				>
					<h2 id="que-hace" className="text-status-title">
						Qué hace la veeduría
					</h2>
					{saved && (
						<Callout variant="info">
							<span role="status" className="font-semibold">
								Guardado: {actionLabel[saved.action]}
							</span>
							<span>“{saved.note}”</span>
						</Callout>
					)}
					<form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
						<div className="flex flex-col gap-2">
							<span aria-hidden className="text-label font-medium">
								Acción
							</span>
							<Controller
								control={form.control}
								name="action"
								render={({ field }) => (
									<Segmented<ChargeAction>
										label="Acción"
										value={field.value}
										onValueChange={field.onChange}
										options={[
											{ value: 'contact', label: actionLabel.contact },
											{ value: 'refer', label: actionLabel.refer },
										]}
									/>
								)}
							/>
							<p className="text-caption font-normal text-text-muted">
								Remitir: Procuraduría o Fiscalía, según el caso.
							</p>
						</div>
						<TextAreaField
							label="Nota de auditoría"
							placeholder="Qué revisaste y qué decides"
							error={form.formState.errors.note?.message}
							{...form.register('note')}
						/>
						<Button type="submit" variant="ink" block>
							Guardar
						</Button>
					</form>
					<p className="text-caption font-normal text-text-muted">
						Contactar usa el mismo WhatsApp anónimo. Nunca se comparte el número con la entidad.
					</p>
				</section>
			</div>
		</>
	);
}
