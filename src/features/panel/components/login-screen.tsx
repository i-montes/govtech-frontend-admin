import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Button } from '@/components/veridia/button';
import { TextField } from '@/components/veridia/field';
import { screenPath } from '@/features/funcionario/screens';
import { ApiError } from '@/lib/api/client';
import { currentSearch, getSafeNext, navigateTo } from '@/lib/navigation';
import { panelAuth, type PanelAuth, type PanelCodeRequest } from '../auth';
import { panelCodeSchema, panelEmailSchema } from '../schemas';
import { roleHome, savePanelSession } from '../session';

const emailFormSchema = z.object({ email: panelEmailSchema });
const codeFormSchema = z.object({ code: panelCodeSchema });
type EmailInput = z.input<typeof emailFormSchema>;
type CodeInput = z.input<typeof codeFormSchema>;

const NETWORK_ERROR = 'No se pudo conectar con el servidor. Revisa tu conexión y vuelve a intentarlo.';
const RATE_LIMITED = 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.';

function attemptsText(left: number) {
	return left === 1 ? 'Te queda 1 intento.' : `Te quedan ${left} intentos.`;
}

function networkMessage(error: unknown) {
	if (error instanceof ApiError && error.isNetworkError) return NETWORK_ERROR;
	throw error;
}

interface LoginScreenProps {
	/** Por defecto el de `PUBLIC_PANEL_AUTH` (el backend real). */
	auth?: PanelAuth;
}

/**
 * L0 · Ingreso al panel de la entidad y la veeduría, en dos pasos: primero el
 * correo y, cuando el código ya salió, el campo para escribirlo.
 */
export function LoginScreen({ auth = panelAuth }: LoginScreenProps) {
	const [request, setRequest] = useState<PanelCodeRequest | null>(null);
	const [message, setMessage] = useState<string | null>(null);
	const emailForm = useForm<EmailInput>({ resolver: zodResolver(emailFormSchema), defaultValues: { email: '' } });
	const codeForm = useForm<CodeInput>({ resolver: zodResolver(codeFormSchema), defaultValues: { code: '' } });

	function backToEmail(notice: string | null) {
		setRequest(null);
		codeForm.reset();
		setMessage(notice);
	}

	async function onEmail({ email }: EmailInput) {
		setMessage(null);
		try {
			const result = await auth.requestCode(email);
			if (result.status === 'rate-limited') {
				setMessage(RATE_LIMITED);
				return;
			}
			setRequest(result);
		} catch (error) {
			setMessage(networkMessage(error));
		}
	}

	async function onCode({ code }: CodeInput) {
		if (!request) return;
		setMessage(null);
		try {
			const result = await auth.verifyCode({ requestId: request.requestId, code });
			if (result.status === 'ok') {
				savePanelSession(result.session);
				navigateTo(getSafeNext(currentSearch(), roleHome[result.session.user.role]));
				return;
			}
			if (result.status === 'rate-limited') {
				setMessage(RATE_LIMITED);
				return;
			}
			if (result.attemptsLeft <= 0) {
				backToEmail('El código ya no sirve. Pide uno nuevo.');
				return;
			}
			codeForm.reset();
			setMessage(`Correo o código incorrectos. ${attemptsText(result.attemptsLeft)}`);
		} catch (error) {
			setMessage(networkMessage(error));
		}
	}

	const alert = message && (
		<p role="alert" className="text-help text-stop">
			{message}
		</p>
	);

	return (
		<div className="flex min-h-dvh flex-col gap-4 bg-bg p-4 lg:flex-row lg:gap-6 lg:p-6">
			<section className="relative isolate flex flex-col justify-between gap-8 overflow-hidden rounded-xl bg-linear-125 from-hero-start from-10% to-hero-end p-6 text-surface shadow-float lg:flex-1 lg:p-12">
				<img src="/brand/veridia-logo-blanco.webp" alt="Verídia" className="h-10 w-auto self-start" />
				<div className="flex max-w-130 flex-col gap-4">
					<h1 className="text-title font-semibold lg:text-hero">
						Las entidades dicen qué entregaron.
						<br />
						<span className="text-on-hero-accent">Los comerciantes confirman qué recibieron.</span>
					</h1>
					<p className="text-body text-on-hero-muted">Panel para entidades y veedurías.</p>
				</div>
				<span
					aria-hidden
					className="pointer-events-none absolute -right-10 -bottom-15 -z-10 size-50 rounded-pill bg-surface/6"
				/>
			</section>

			<main className="flex w-full shrink-0 flex-col items-center justify-center gap-4 lg:w-130">
				<div className="flex w-full max-w-105 flex-col gap-5 rounded-xl bg-surface p-6 shadow-soft lg:p-10">
					<h2 className="text-title lg:text-display">Ingresa a tu panel</h2>
					<p className="text-label font-normal text-text-muted">
						Las cuentas las crea el operador de Verídia; no hay registro abierto.
					</p>

					{request ? (
						<form noValidate onSubmit={codeForm.handleSubmit(onCode)} className="flex flex-col gap-5">
							<p className="text-label font-normal">
								Te enviamos un código a <strong className="font-semibold">{request.sentTo.email}</strong> y al
								celular <strong className="font-semibold">{request.sentTo.phone}</strong>.
							</p>
							<TextField
								label="Código de 6 dígitos"
								inputMode="numeric"
								autoComplete="one-time-code"
								maxLength={6}
								autoFocus
								error={codeForm.formState.errors.code?.message}
								{...codeForm.register('code')}
							/>
							{alert}
							<Button type="submit" variant="primary" block disabled={codeForm.formState.isSubmitting}>
								Entrar
							</Button>
							<Button type="button" variant="ghost" block onClick={() => backToEmail(null)}>
								Cambiar correo
							</Button>
						</form>
					) : (
						<form noValidate onSubmit={emailForm.handleSubmit(onEmail)} className="flex flex-col gap-5">
							<TextField
								label="Correo institucional"
								type="email"
								autoComplete="email"
								placeholder="nombre@cali.gov.co"
								help="Te enviaremos un código de 6 dígitos al correo y al celular."
								error={emailForm.formState.errors.email?.message}
								{...emailForm.register('email')}
							/>
							{alert}
							<Button type="submit" variant="primary" block disabled={emailForm.formState.isSubmitting}>
								Enviar código
							</Button>
						</form>
					)}

					<p className="text-caption font-normal text-text-muted">
						3 intentos y bloqueo temporal. Cada ingreso queda en la bitácora.
					</p>
				</div>
				<Button variant="ghost" block href={screenPath('F01')} className="max-w-105 border-0 hover:bg-transparent hover:underline hover:underline-offset-4">
					Iniciar sesión como funcionario
				</Button>
			</main>
		</div>
	);
}
