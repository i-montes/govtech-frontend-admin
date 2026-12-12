import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { signIn } from '@/lib/auth/client';
import { loginSchema, type LoginInput } from '../schemas';

// BORRADOR: método de login (email/contraseña) pendiente de confirmar con el backend.
export function LoginForm() {
	const [serverError, setServerError] = useState<string | null>(null);
	const form = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });
	const { errors, isSubmitting } = form.formState;

	async function onSubmit(values: LoginInput) {
		setServerError(null);
		const { error } = await signIn.email(values);
		if (error) {
			setServerError(error.message ?? 'No se pudo iniciar sesión');
			return;
		}
		const next = new URLSearchParams(window.location.search).get('next');
		window.location.assign(next?.startsWith('/') ? next : '/');
	}

	return (
		<Card className="w-full max-w-sm">
			<CardHeader>
				<CardTitle>Iniciar sesión</CardTitle>
				<CardDescription>Ingresa con tu correo institucional</CardDescription>
			</CardHeader>
			<CardContent>
				<form onSubmit={form.handleSubmit(onSubmit)} noValidate>
					<FieldGroup>
						<Field data-invalid={!!errors.email}>
							<FieldLabel htmlFor="email">Correo</FieldLabel>
							<Input id="email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register('email')} />
							<FieldError errors={[errors.email]} />
						</Field>
						<Field data-invalid={!!errors.password}>
							<FieldLabel htmlFor="password">Contraseña</FieldLabel>
							<Input id="password" type="password" autoComplete="current-password" aria-invalid={!!errors.password} {...form.register('password')} />
							<FieldError errors={[errors.password]} />
						</Field>
						{serverError && <FieldError>{serverError}</FieldError>}
						<Button type="submit" disabled={isSubmitting}>
							{isSubmitting ? 'Ingresando…' : 'Ingresar'}
						</Button>
					</FieldGroup>
				</form>
			</CardContent>
		</Card>
	);
}
