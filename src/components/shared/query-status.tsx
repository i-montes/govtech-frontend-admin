import type { ReactNode } from 'react';
import { AlertCircleIcon, WifiOffIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useOnlineStatus } from '@/hooks/use-online-status';
import type { ApiError } from '@/lib/api/client';

type QueryStatusProps<T> = {
	data: T | undefined;
	error: ApiError | undefined;
	isLoading: boolean;
	onRetry?: () => void;
	loading?: ReactNode;
	children: (data: T) => ReactNode;
};

/**
 * Representación estándar de los estados de una consulta (cargando / error / sin conexión / datos).
 * Úsalo en vez de reimplementar estos estados en cada componente.
 */
export function QueryStatus<T>({ data, error, isLoading, onRetry, loading, children }: QueryStatusProps<T>) {
	const online = useOnlineStatus();

	return (
		<>
			{!online && (
				<Alert>
					<WifiOffIcon />
					<AlertTitle>Sin conexión</AlertTitle>
					<AlertDescription>Mostrando los últimos datos disponibles. Se actualizará al recuperar la conexión.</AlertDescription>
				</Alert>
			)}
			{error && data === undefined && (
				<Alert variant="destructive">
					<AlertCircleIcon />
					<AlertTitle>No se pudo cargar la información</AlertTitle>
					<AlertDescription>
						{error.message}
						{onRetry && (
							<Button variant="outline" size="sm" onClick={onRetry}>
								Reintentar
							</Button>
						)}
					</AlertDescription>
				</Alert>
			)}
			{isLoading && data === undefined && (loading ?? <Skeleton className="h-24 w-full" />)}
			{data !== undefined && children(data)}
		</>
	);
}
