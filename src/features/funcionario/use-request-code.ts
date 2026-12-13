import { officerAuth } from './auth';
import type { LoginInput } from './schemas';
import { useFuncionarioStore } from './store';

/**
 * Pide un código nuevo (F01, "Olvidé mi PIN", F04c, F03) y lleva a F02, o a F02c
 * si el servidor pide esperar por el límite de intentos por minuto.
 */
export function useRequestCode() {
	const codeSent = useFuncionarioStore((s) => s.codeSent);
	const rateLimit = useFuncionarioStore((s) => s.rateLimit);
	const navigate = useFuncionarioStore((s) => s.navigate);
	const codeRequestFailed = useFuncionarioStore((s) => s.codeRequestFailed);

	return async function requestCode(input: LoginInput, options?: { replace?: boolean }) {
		if (useFuncionarioStore.getState().rateLimitedUntil > Date.now()) {
			navigate('F02c', options);
			return;
		}
		let result: Awaited<ReturnType<typeof officerAuth.requestCode>>;
		try {
			result = await officerAuth.requestCode(input);
		} catch {
			// Sin conexión o error del servidor: F01 lo avisa y conserva los datos para reintentar.
			codeRequestFailed(input);
			navigate('F01', options);
			return;
		}
		if (result.status === 'rate-limited') {
			rateLimit(result.retryAfterSeconds);
			navigate('F02c', options);
			return;
		}
		const { status: _sent, ...request } = result;
		codeSent(input, request);
		navigate('F02', options);
	};
}
