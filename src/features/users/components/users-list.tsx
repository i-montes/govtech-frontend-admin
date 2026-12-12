import { QueryStatus } from '@/components/shared/query-status';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useUsers } from '../api/queries';
import { useUsersUiStore } from '../store';

// BORRADOR / EJEMPLO: SWR para datos del servidor + Zustand para estado de UI.
export function UsersList() {
	const { data, error, isLoading, mutate } = useUsers();
	const search = useUsersUiStore((s) => s.search);
	const setSearch = useUsersUiStore((s) => s.setSearch);

	return (
		<Card>
			<CardHeader>
				<CardTitle>Usuarios</CardTitle>
			</CardHeader>
			<CardContent className="flex flex-col gap-4">
				<Input placeholder="Buscar…" value={search} onChange={(e) => setSearch(e.target.value)} />
				<QueryStatus data={data} error={error} isLoading={isLoading} onRetry={() => mutate()}>
					{(users) => (
						<ul className="divide-y">
							{users
								.filter((u) => u.name.toLowerCase().includes(search.toLowerCase()))
								.map((u) => (
									<li key={u.id} className="py-2 text-sm">
										{u.name} <span className="text-muted-foreground">· {u.email}</span>
									</li>
								))}
						</ul>
					)}
				</QueryStatus>
			</CardContent>
		</Card>
	);
}
