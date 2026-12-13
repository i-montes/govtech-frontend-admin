import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Button } from '@/components/veridia/button';
import { Callout } from '@/components/veridia/callout';
import { CheckRow } from '@/components/veridia/check-row';
import { PageHeader } from '@/components/veridia/desktop-shell';
import { SelectField, TextField } from '@/components/veridia/field';
import { navigateTo } from '@/lib/navigation';
import { cityZones } from '@/lib/zones';
import { addPoint, loadEntity, pointExists } from '../entity';
import { SUPPORTS_PATH } from './supports-screen';

/** De 6:00 a 20:00, cada hora. */
export const hourOptions = Array.from({ length: 15 }, (_, index) => {
	const label = `${index + 6}:00`;
	return { value: label, label };
});
const hourNumber = (label: string) => Number(label.split(':')[0]);

const pointFormSchema = z
	.object({
		name: z
			.string()
			.trim()
			.min(3, 'Escribe el nombre del punto')
			.refine((name) => !pointExists(name), 'Ya existe un punto con ese nombre'),
		address: z.string().trim().min(3, 'Escribe la dirección o una referencia'),
		zone: z.string().min(1, 'Elige la comuna o zona'),
		opens: z.string(),
		closes: z.string(),
		officerIds: z.array(z.string()).min(1, 'Elige al menos un funcionario'),
	})
	.refine((values) => hourNumber(values.closes) > hourNumber(values.opens), {
		path: ['closes'],
		message: 'Debe cerrar después de abrir',
	});
type PointFormInput = z.input<typeof pointFormSchema>;

/** A3b · Agregar punto de entrega. */
export function PointFormScreen() {
	const [state] = useState(loadEntity);
	const officers = state.officers.filter((o) => o.status !== 'inactive');
	const pointName = (id: string) => state.points.find((p) => p.id === id)?.name ?? '';
	const form = useForm<PointFormInput>({
		resolver: zodResolver(pointFormSchema),
		defaultValues: { name: '', address: '', zone: '', opens: '8:00', closes: '16:00', officerIds: [] },
	});
	const { errors } = form.formState;

	function onSubmit(values: PointFormInput) {
		addPoint({
			name: values.name.trim(),
			address: values.address.trim(),
			zone: values.zone,
			opens: values.opens,
			closes: values.closes,
			officerIds: values.officerIds,
		});
		navigateTo(SUPPORTS_PATH);
	}

	return (
		<>
			<PageHeader
				back={{ label: 'Apoyos y puntos', href: SUPPORTS_PATH }}
				title="Agregar punto de entrega"
				description="Dónde entrega tu entidad. Los funcionarios lo eligen al iniciar su jornada."
			/>
			<div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-10">
				<form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex w-full shrink-0 flex-col gap-5 lg:w-130">
					<TextField label="Nombre del punto" placeholder="Ej. Punto Siloé" error={errors.name?.message} {...form.register('name')} />
					<TextField
						label="Dirección o referencia"
						placeholder="Ej. Frente a la galería"
						error={errors.address?.message}
						{...form.register('address')}
					/>
					<SelectField
						label="Comuna o zona"
						error={errors.zone?.message}
						options={[{ value: '', label: 'Selecciona' }, ...cityZones]}
						{...form.register('zone')}
					/>
					<div className="grid grid-cols-2 gap-3">
						<SelectField label="Abre" options={hourOptions} {...form.register('opens')} />
						<SelectField label="Cierra" options={hourOptions} error={errors.closes?.message} {...form.register('closes')} />
					</div>
					<fieldset className="flex flex-col gap-2">
						<legend className="mb-2 text-label font-medium">Funcionarios asignados</legend>
						<Controller
							control={form.control}
							name="officerIds"
							render={({ field }) => (
								<>
									{officers.map((officer) => (
										<CheckRow
											key={officer.id}
											checked={field.value.includes(officer.id)}
											onCheckedChange={(checked) =>
												field.onChange(
													checked ? [...field.value, officer.id] : field.value.filter((id) => id !== officer.id),
												)
											}
										>
											{officer.name} · {officer.id}{' '}
											<span className="text-text-muted">· hoy en {pointName(officer.pointId)}</span>
										</CheckRow>
									))}
								</>
							)}
						/>
						{errors.officerIds && <p className="text-help text-stop">{errors.officerIds.message}</p>}
					</fieldset>
					<div className="flex flex-col gap-3 pt-2 sm:flex-row">
						<Button type="submit" variant="primary" className="w-full sm:w-52">
							Guardar
						</Button>
						<Button variant="ghost" href={SUPPORTS_PATH} className="w-full sm:w-56">
							Cancelar
						</Button>
					</div>
				</form>
				<div className="flex min-w-0 flex-1 flex-col gap-4">
					<div className="flex h-48 items-center justify-center rounded-lg lg:h-103 border-[1.5px] border-dashed border-border-strong text-label font-normal text-text-muted">
						Mapa: ubica el punto
					</div>
					<Callout variant="info">
						La zona se usa para el dashboard público por comuna. Nunca se publica quién entregó a quién.
					</Callout>
				</div>
			</div>
		</>
	);
}
