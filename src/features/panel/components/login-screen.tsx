import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Button } from '@/components/veridia/button';
import { TextField } from '@/components/veridia/field';
import { ApiError } from '@/lib/api/client';
import { currentSearch, getSafeNext, navigateTo } from '@/lib/navigation';
import { DEMO_PANEL_CODE, demoPanelAccounts, panelAuth, type PanelAuth, type PanelCodeRequest } from '../auth';
import { panelCodeSchema, panelEmailSchema } from '../schemas';
import { roleHome, savePanelSession } from '../session';

const formSchema = z.object({ email: panelEmailSchema, code: z.string() });
type FormInput = z.input<typeof formSchema>;

const NETWORK_ERROR = 'No se pudo conectar con el servidor. Revisa tu conexión y vuelve a intentarlo.';
const RATE_LIMITED = 'Demasiados intentos. Espera un minuto y vuelve a intentarlo.';

function attemptsText(left: number) {
	return left === 1 ? 'Te queda 1 intento.' : `Te quedan ${left} intentos.`;
}

interface LoginScreenProps {
	/** Las pruebas pasan una demo nueva; la app usa la de `PUBLIC_PANEL_AUTH`. */
	auth?: PanelAuth;
}

/** L0 · Ingreso al panel de la entidad y la veeduría: correo y código de 6 dígitos. */
export function LoginScreen({ auth = panelAuth }: LoginScreenProps) {
	const [request, setRequest] = useState<PanelCodeRequest | null>(null);
	const [message, setMessage] = useState<string | null>(null);
	const form = useForm<FormInput>({
		resolver: zodResolver(formSchema),
		defaultValues: { email: '', code: '' },
	});
	const { errors, isSubmitting } = form.formState;

	async function enter(requestId: string, code: string) {
		const result = await auth.verifyCode({ requestId, code });
		if (result.status === 'ok') {
			savePanelSession(result.session);
			navigateTo(getSafeNext(currentSearch(), roleHome[result.session.user.role]));
			return;
		}
		if (result.status === 'rate-limited') {
			setMessage(RATE_LIMITED);
			return;
		}
		form.resetField('code');
		if (result.attemptsLeft <= 0) {
			setRequest(null);
			setMessage('El código ya no sirve. Presiona Entrar para pedir uno nuevo.');
			return;
		}
		setMessage(`Correo o código incorrectos. ${attemptsText(result.attemptsLeft)}`);
	}

	async function onSubmit(values: FormInput) {
		setMessage(null);
		try {
			if (!request) {
				const result = await auth.requestCode(values.email);
				if (result.status === 'rate-limited') {
					setMessage(RATE_LIMITED);
					return;
				}
				setRequest(result);
				return;
			}
			const code = panelCodeSchema.safeParse(values.code);
			if (!code.success) {
				form.setError('code', { message: code.error.issues[0]?.message });
				return;
			}
			await enter(request.requestId, code.data);
		} catch (error) {
			if (error instanceof ApiError && error.isNetworkError) {
				setMessage(NETWORK_ERROR);
				return;
			}
			throw error;
		}
	}

	async function enterAsDemo(email: string) {
		setMessage(null);
		try {
			const result = await auth.requestCode(email);
			if (result.status === 'rate-limited') {
				setMessage(RATE_LIMITED);
				return;
			}
			await enter(result.requestId, DEMO_PANEL_CODE);
		} catch (error) {
			if (error instanceof ApiError && error.isNetworkError) {
				setMessage(NETWORK_ERROR);
				return;
			}
			throw error;
		}
	}

	const emailField = form.register('email', {
		// Otro correo invalida el código pedido para el anterior.
		onChange: () => {
			if (request) {
				setRequest(null);
				form.resetField('code');
			}
		},
	});

	return (
		<div className="flex min-h-dvh gap-6 bg-bg p-6">
			<section className="relative isolate flex flex-1 flex-col justify-between overflow-hidden rounded-xl bg-linear-125 from-hero-start from-10% to-hero-end p-12 text-surface shadow-float">
				<span className="inline-flex self-start rounded-pill bg-surface px-4.5 py-2.5">
					<img src="/brand/veridia-principal.svg" alt="Veridia" className="h-7.5 w-auto" />
				</span>
				<div className="flex max-w-130 flex-col gap-4">
					<h1 className="text-hero font-semibold">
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

			<main className="flex w-130 shrink-0 items-center justify-center">
				<div className="flex w-105 flex-col gap-5 rounded-xl bg-surface p-10 shadow-soft">
					<h2 className="text-display">Ingresa a tu panel</h2>
					<p className="text-label font-normal text-text-muted">
						Las cuentas las crea el operador de Veridia; no hay registro abierto.
					</p>

					<form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5">
						<TextField
							label="Correo institucional"
							type="email"
							autoComplete="email"
							placeholder="nombre@cali.gov.co"
							error={errors.email?.message}
							{...emailField}
						/>
						<TextField
							label="Código de 6 dígitos"
							inputMode="numeric"
							autoComplete="one-time-code"
							maxLength={6}
							placeholder="Te lo enviamos al correo y al celular"
							disabled={!request}
							help={
								request
									? `Te lo enviamos a ${request.sentTo.email} y al celular ${request.sentTo.phone}.`
									: undefined
							}
							error={errors.code?.message}
							{...form.register('code')}
						/>
						{message && (
							<p role="alert" className="text-help text-stop">
								{message}
							</p>
						)}
						<Button type="submit" variant="primary" block disabled={isSubmitting}>
							Entrar
						</Button>
					</form>

					<div
						className="flex items-start gap-3.5 rounded-pill border-[1.5px] border-dashed border-border-strong px-3.5 py-2 text-caption font-normal text-text-muted"
					>
						<span>Prototipo:</span>
						<button
							type="button"
							onClick={() => enterAsDemo(demoPanelAccounts.entidad)}
							className="min-h-9 text-left leading-tight font-semibold text-brand-blue hover:underline"
						>
							Entrar como entidad
						</button>
						<button
							type="button"
							onClick={() => enterAsDemo(demoPanelAccounts.veeduria)}
							className="min-h-9 text-left leading-tight font-semibold text-brand-blue hover:underline"
						>
							Entrar como veeduría
						</button>
					</div>
					<p className="text-caption font-normal text-text-muted">
						3 intentos y bloqueo temporal. Cada ingreso queda en la bitácora.
					</p>
				</div>
			</main>
		</div>
	);
}
