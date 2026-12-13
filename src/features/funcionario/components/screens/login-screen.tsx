import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Button } from '@/components/veridia/button';
import { TextField } from '@/components/veridia/field';
import { Callout } from '@/components/veridia/callout';
import { HeroCard, HeroTitle } from '@/components/veridia/hero-card';
import { Segmented } from '@/components/veridia/segmented';
import { PANEL_LOGIN } from '@/features/panel/session';
import { documentTypes, loginSchema, todayIso, type LoginInput } from '../../schemas';
import { useFuncionarioStore } from '../../store';
import { useRequestCode } from '../../use-request-code';
import { ScreenFrame } from '../screen-frame';

/** F01 · Inicio de sesión: documento y fecha. */
export function LoginScreen() {
	const previous = useFuncionarioStore((s) => s.login);
	const notice = useFuncionarioStore((s) => s.loginNotice);
	const requestCode = useRequestCode();

	const form = useForm<LoginInput>({
		resolver: zodResolver(loginSchema),
		defaultValues: previous ?? { documentType: 'CC', documentNumber: '', issueDate: '' },
	});
	const { errors, isSubmitting } = form.formState;

	async function onSubmit(values: LoginInput) {
		await requestCode(values);
	}

	return (
		<ScreenFrame
			footer={
				<>
					<Button variant="primary" block type="submit" form="login-form" disabled={isSubmitting}>
						Enviar código
					</Button>
					<Button
						variant="ghost"
						block
						href={`${PANEL_LOGIN}/`}
						className="border-0 hover:bg-transparent hover:underline hover:underline-offset-4"
					>
						Iniciar sesión como administrador
					</Button>
				</>
			}
		>
			<HeroCard className="gap-2">
				<HeroTitle accent="jornada">Inicia tu</HeroTitle>
				<p className="text-help text-on-hero-muted">
					Sin contraseña: te enviamos un código al celular que registró tu entidad.
				</p>
			</HeroCard>

			{notice === 'network' && (
				<Callout variant="info">No pudimos pedir el código. Revisa la señal e intenta de nuevo.</Callout>
			)}
			{notice === 'code-dead' && (
				<Callout variant="info">El código ya no sirve. Revisa tus datos y pide uno nuevo.</Callout>
			)}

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
