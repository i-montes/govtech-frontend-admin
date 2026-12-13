import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Button } from '@/components/veridia/button';
import { TextField } from '@/components/veridia/field';
import { HeroCard, HeroTitle } from '@/components/veridia/hero-card';
import { Segmented } from '@/components/veridia/segmented';
import { officerAuth } from '../../auth';
import { documentTypes, loginSchema, todayIso, type LoginInput } from '../../schemas';
import { useFuncionarioStore } from '../../store';
import { ScreenFrame } from '../screen-frame';

/** F01 · Inicio de sesión: documento y fecha. */
export function LoginScreen() {
	const previous = useFuncionarioStore((s) => s.login);
	const lockedUntil = useFuncionarioStore((s) => s.loginLockedUntil);
	const startLogin = useFuncionarioStore((s) => s.startLogin);
	const navigate = useFuncionarioStore((s) => s.navigate);

	const form = useForm<LoginInput>({
		resolver: zodResolver(loginSchema),
		defaultValues: previous ?? { documentType: 'cc', documentNumber: '', issueDate: '' },
	});
	const { errors, isSubmitting } = form.formState;

	async function onSubmit(values: LoginInput) {
		if (lockedUntil > Date.now()) {
			navigate('F02c');
			return;
		}
		await officerAuth.requestCode(values);
		startLogin(values);
		navigate('F02');
	}

	return (
		<ScreenFrame
			footer={
				<Button variant="primary" block type="submit" form="login-form" disabled={isSubmitting}>
					Enviar código
				</Button>
			}
		>
			<HeroCard className="gap-2">
				<HeroTitle accent="jornada">Inicia tu</HeroTitle>
				<p className="text-help text-on-hero-muted">
					Sin contraseña: te enviamos un código al celular que registró tu entidad.
				</p>
			</HeroCard>

			<form id="login-form" noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
				<fieldset className="flex flex-col gap-2">
					<legend className="mb-2 text-label font-medium">Tipo de documento</legend>
					<Controller
						control={form.control}
						name="documentType"
						render={({ field }) => (
							<Segmented label="Tipo de documento" options={documentTypes} value={field.value} onValueChange={field.onChange} />
						)}
					/>
				</fieldset>
				<TextField
					label="Número de documento"
					placeholder="Solo números"
					inputMode="numeric"
					autoComplete="off"
					error={errors.documentNumber?.message}
					{...form.register('documentNumber')}
				/>
				<TextField
					label="Fecha de expedición"
					type="date"
					max={todayIso()}
					autoComplete="off"
					error={errors.issueDate?.message}
					{...form.register('issueDate')}
				/>
			</form>
		</ScreenFrame>
	);
}
