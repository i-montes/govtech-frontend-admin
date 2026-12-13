import { useEffect, type ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { useSession } from '@/lib/auth/client';
import { replaceWith } from '@/lib/navigation';

/**
 * Protege contenido en el cliente: sin sesión, redirige a /login.
 * Es una barrera de UX, no de seguridad: el backend debe validar la sesión en cada request.
 * Montar con `client:only="react"` para evitar desajustes de hidratación.
 */
export function AuthGuard({ children }: { children: ReactNode }) {
	const { data: session, isPending } = useSession();

	useEffect(() => {
		if (!isPending && !session) {
			const next = encodeURIComponent(window.location.pathname + window.location.search);
			replaceWith(`/login?next=${next}`);
		}
	}, [isPending, session]);

	if (isPending || !session) return <Skeleton className="h-32 w-full" />;
	return <>{children}</>;
}
