import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Button, TextLink } from '@/components/veridia/button';
import { Callout } from '@/components/veridia/callout';
import { PageHeader } from '@/components/veridia/desktop-shell';
import { TextField } from '@/components/veridia/field';
import { Segmented } from '@/components/veridia/segmented';
import { navigateTo } from '@/lib/navigation';
import type { SupportFrequency, SupportMode } from '@/mocks/panel-entity';
import { addSupport, supportExists } from '../entity';
import { COMPATIBILITY_PATH } from './compatibility-screen';
import { SUPPORTS_PATH } from './supports-screen';

const supportFormSchema = z.object({
	name: z
		.string()
		.trim()
		.min(3, 'Escribe el nombre del apoyo')
		.refine((name) => !supportExists(name), 'Ya existe un apoyo con ese nombre'),
	mode: z.enum(['units', 'money']),
	value: z.string().trim().min(1, 'Escribe cuánto recibe cada persona'),
	frequency: z.enum(['once', 'monthly']),
});
type SupportFormInput = z.input<typeof supportFormSchema>;

const frequencyHelp: Record<SupportFrequency, string> = {
	once: 'Si ya lo recibió, el semáforo sale en rojo.',
	monthly: 'Si ya lo recibió este mes, el semáforo sale en rojo.',
};

/** A3a · Agregar apoyo. */
export function SupportFormScreen() {
	const form = useForm<SupportFormInput>({
		resolver: zodResolver(supportFormSchema),
		defaultValues: { name: '', mode: 'units', value: '', frequency: 'once' },
	});
	const frequency = form.watch('frequency');
	const { errors } = form.formState;

	function onSubmit(values: SupportFormInput) {
		addSupport({ name: values.name.trim(), mode: values.mode, value: values.value.trim(), frequency: values.frequency });
		navigateTo(SUPPORTS_PATH);
	}

	return (
		<>
			<PageHeader
				back={{ label: 'Apoyos y puntos', href: SUPPORTS_PATH }}
				title="Agregar apoyo"
				description="Define qué entrega tu entidad y las reglas que usa el semáforo."
			/>
			<div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-10">
				<form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex w-full shrink-0 flex-col gap-5 lg:w-130">
					<TextField label="Nombre del apoyo" placeholder="Ej. Mercado" error={errors.name?.message} {...form.register('name')} />
					<div className="flex flex-col gap-2">
						<span aria-hidden className="text-label font-medium">
							Se entrega como
						</span>
						<Controller
							control={form.control}
							name="mode"
							render={({ field }) => (
								<Segmented<SupportMode>
									label="Se entrega como"
									value={field.value}
									onValueChange={field.onChange}
									options={[
										{ value: 'units', label: 'Unidades' },
										{ value: 'money', label: 'Monto en dinero' },
									]}
								/>
							)}
						/>
					</div>
					<TextField
						label="Valor por persona"
						placeholder="Ej. 1 mercado o $500.000"
						error={errors.value?.message}
						{...form.register('value')}
					/>
					<div className="flex flex-col gap-2">
						<span aria-hidden className="text-label font-medium">
							¿Cuántas veces puede recibirlo una persona?
						</span>
						<Controller
							control={form.control}
							name="frequency"
							render={({ field }) => (
								<Segmented<SupportFrequency>
									label="¿Cuántas veces puede recibirlo una persona?"
									value={field.value}
									onValueChange={field.onChange}
									options={[
										{ value: 'once', label: 'Una sola vez' },
										{ value: 'monthly', label: 'Una vez por mes' },
									]}
								/>
							)}
						/>
						<p className="text-caption font-normal text-text-muted">{frequencyHelp[frequency]}</p>
					</div>
					<div className="flex flex-col gap-2 rounded-lg bg-surface p-4 shadow-soft">
						<p className="text-label font-semibold">Compatibilidad con otros apoyos</p>
						<p className="text-label font-normal text-text-muted">
							Se define en la tabla de compatibilidad, versionada y pública.
						</p>
						<TextLink href={COMPATIBILITY_PATH} className="w-fit text-label">
							Ir a la tabla de compatibilidad
						</TextLink>
					</div>
					<div className="flex flex-col gap-3 sm:flex-row">
						<Button type="submit" variant="primary" className="w-full sm:w-52">
							Guardar
						</Button>
						<Button variant="ghost" href={SUPPORTS_PATH} className="w-full sm:w-56">
							Cancelar
						</Button>
					</div>
				</form>
				<div className="flex min-w-0 flex-1 flex-col gap-4">
					<Callout variant="rule">
						<span className="font-semibold">Así se verá en el semáforo</span>
						<span>Verde: no tiene ningún apoyo incompatible.</span>
						<span>Rojo: ya tiene este apoyo u otro incompatible, de cualquier entidad.</span>
						<span>Amarillo: falta la regla en la tabla o Temis duda de la identidad.</span>
					</Callout>
					<Callout variant="info">
						Los cambios quedan en la bitácora. El apoyo aparece en lo publicado cuando tenga entregas, siempre agregado.
					</Callout>
				</div>
			</div>
		</>
	);
}
