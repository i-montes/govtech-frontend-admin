import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Button } from '@/components/veridia/button';
import { CheckRow } from '@/components/veridia/check-row';
import { CodeInput } from '@/components/veridia/code-input';
import { SelectField, TextField } from '@/components/veridia/field';
import { getZones, preregister } from '../../data';
import { preregistrationSchema, type Preregistration, type PreregistrationInput } from '../../schemas';
import { useFuncionarioStore } from '../../store';
import { ScreenFrame } from '../screen-frame';

/** F12 · Sin historial: no se entrega hoy, se prerregistra para la lista de prioridad. */
export function PreregisterScreen() {
	const navigate = useFuncionarioStore((s) => s.navigate);
	const form = useForm<PreregistrationInput, unknown, Preregistration>({
		resolver: zodResolver(preregistrationSchema),
		defaultValues: { consent: false, phone: '', zone: '', code: '' },
	});
	const { errors, isSubmitting } = form.formState;

	async function onSubmit(values: Preregistration) {
		const result = await preregister(values);
		if (result === 'invalid-code') {
			form.setError('code', { message: 'El código no coincide. Pídele que revise el SMS.' });
			return;
		}
		navigate('F13', { replace: true });
	}

	return (
		<ScreenFrame
			back={{ label: 'Nueva búsqueda', fallback: 'F07' }}
			footer={
				<>
					<Button variant="primary" block type="submit" form="prereg-form" disabled={isSubmitting}>
						Prerregistrar
					</Button>
					<Button block onClick={() => navigate('F06', { replace: true })}>
						Cancelar
					</Button>
				</>
			}
		>
			<h1 className="text-title">No está en ninguna lista</h1>
			<p className="text-help text-text-muted">Hoy no se entrega. Lo prerregistramos para la lista de prioridad.</p>

			<form id="prereg-form" noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
				<Controller
					control={form.control}
					name="consent"
					render={({ field }) => (
						<CheckRow checked={field.value} onCheckedChange={field.onChange} error={errors.consent?.message}>
							Autoriza el uso de sus datos (Ley 1581)
						</CheckRow>
					)}
				/>
				<TextField
					label="Celular del comerciante"
					placeholder="300 000 0000"
					inputMode="tel"
					autoComplete="off"
					error={errors.phone?.message}
					{...form.register('phone')}
				/>
				<SelectField
					label="Comuna o zona"
					options={[{ value: '', label: 'Selecciona' }, ...getZones()]}
					error={errors.zone?.message}
					{...form.register('zone')}
				/>
				<div className="flex flex-col gap-2">
					<span className="text-label">Código que le llegó</span>
					<Controller
						control={form.control}
						name="code"
						render={({ field }) => (
							<CodeInput
								id="prereg-code"
								label="Código que le llegó"
								value={field.value}
								onChange={field.onChange}
								error={Boolean(errors.code)}
								help={errors.code?.message}
							/>
						)}
					/>
				</div>
			</form>
		</ScreenFrame>
	);
}
