import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Button } from '@/components/veridia/button';
import { TextField } from '@/components/veridia/field';
import { OptionList } from '@/components/veridia/option';
import { sendReport } from '../../data';
import { documentTypes, reportReasons, reportSchema, type Report, type ReportInput } from '../../schemas';
import { useFuncionarioStore } from '../../store';
import { useLookup } from '../../use-lookup';
import { InfoCard } from '../info-card';
import { ScreenFrame } from '../screen-frame';

/** F11 · Reportar un error en los datos (desde el rojo o el amarillo). No se entrega. */
export function ReportScreen() {
	const navigate = useFuncionarioStore((s) => s.navigate);
	const showNotice = useFuncionarioStore((s) => s.showNotice);
	const current = useLookup();

	const form = useForm<ReportInput, unknown, Report>({
		resolver: zodResolver(reportSchema),
		defaultValues: { reason: null, note: '' },
	});
	const { errors, isSubmitting } = form.formState;

	if (!current?.entry) return null;
	const { entry, lookup, result } = current;
	const documentLabel = documentTypes.find((t) => t.value === lookup.documentType)?.label ?? lookup.documentType;
	// El apoyo que causó el rojo o el amarillo; si no hay, el más reciente.
	const record = 'record' in result ? result.record : entry.received[0];

	async function onSubmit(values: Report) {
		await sendReport({ entryKey: entry.key, reason: values.reason ?? 'other', note: values.note });
		showNotice('Reporte enviado. Se abrió un caso para el admin y la veeduría.');
		navigate('F06', { replace: true });
	}

	return (
		<ScreenFrame
			back={{ label: 'Volver', fallback: 'F07' }}
			footer={
				<>
					<Button variant="primary" block type="submit" form="report-form" disabled={isSubmitting}>
						Enviar reporte
					</Button>
					<Button block onClick={() => navigate('F06', { replace: true })}>
						Cancelar
					</Button>
				</>
			}
		>
			<h1 className="text-title">Reportar un error</h1>
			<InfoCard title={`${documentLabel} ${entry.maskedDocument} · ${entry.maskedName}`}>
				{record ? `Ya recibió: ${record.supportName} · ${record.provider} · ${record.date}` : 'Sin apoyos recibidos'}
			</InfoCard>

			<form id="report-form" noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
				<section className="flex flex-col gap-2">
					<h2 className="text-label">¿Qué pasó?</h2>
					<Controller
						control={form.control}
						name="reason"
						render={({ field }) => (
							<OptionList label="¿Qué pasó?" options={reportReasons} value={field.value} onValueChange={field.onChange} />
						)}
					/>
					{errors.reason && <p className="text-help text-stop">{errors.reason.message}</p>}
				</section>
				<TextField
					label={form.watch('reason') === 'other' ? 'Nota' : 'Nota (opcional)'}
					placeholder="Cuéntanos en pocas palabras"
					maxLength={200}
					error={errors.note?.message}
					{...form.register('note')}
				/>
			</form>
			<p className="text-help text-text-muted">No se entrega. Se abre un caso para el admin y la veeduría.</p>
		</ScreenFrame>
	);
}
