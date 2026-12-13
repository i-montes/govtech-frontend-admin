import { useEffect, useState, type ReactNode } from 'react';
import { CreditCard, Inbox, List, LogOut, ShieldCheck, TriangleAlert, Upload, User } from 'lucide-react';

import { DesktopShell, PanelTopBar, Sidebar, type SidebarItem } from '@/components/veridia/desktop-shell';
import { breakpoints, useMediaQuery } from '@/hooks/use-media-query';
import { ApiError } from '@/lib/api/client';
import { currentPath, navigateTo, replaceWith } from '@/lib/navigation';
import { panelAuth, type PanelAuth, type PanelRole, type PanelUser } from '../auth';
import { clearPanelSession, loadPanelSession, PANEL_LOGIN, roleHome } from '../session';

const menus: Record<PanelRole, ReadonlyArray<SidebarItem>> = {
	entidad: [
		{ label: 'Cargar listas', icon: <Upload aria-hidden />, href: '/panel/entidad/lista' },
		{ label: 'Pagos', icon: <CreditCard aria-hidden />, href: '/panel/entidad/pagos' },
		{ label: 'Apoyos y puntos', icon: <List aria-hidden />, href: '/panel/entidad/apoyos' },
		{ label: 'Compatibilidad', icon: <ShieldCheck aria-hidden />, href: '/panel/entidad/compatibilidad' },
		{ label: 'Funcionarios', icon: <User aria-hidden />, href: '/panel/entidad/funcionarios' },
		{ label: 'Alertas', icon: <TriangleAlert aria-hidden />, href: '/panel/entidad/alertas' },
	],
	veeduria: [{ label: 'Bandeja', icon: <Inbox aria-hidden />, href: '/panel/veeduria/bandeja' }],
};

function orgName(user: PanelUser) {
	return user.role === 'veeduria' ? 'Veeduría · Personería de Cali' : (user.entity?.name ?? user.name);
}

type State = { status: 'checking' } | { status: 'ready'; user: PanelUser; token: string } | { status: 'error'; message: string };

interface PanelShellProps {
	/** Rol que puede ver esta pantalla. El otro rol va a su propia pantalla de inicio. */
	role: PanelRole;
	/** `href` del menú que queda marcado. */
	current: string;
	children: ReactNode;
	auth?: PanelAuth;
}

/**
 * Marco de toda pantalla del panel: confirma la sesión con el servidor, impide
 * que un rol vea pantallas del otro (V2b es solo de la veeduría) y pinta el menú
 * de su rol. Es una barrera de UX: el backend valida el token en cada petición.
 */
export function PanelShell({ role, current, children, auth = panelAuth }: PanelShellProps) {
	const [state, setState] = useState<State>({ status: 'checking' });
	const wide = useMediaQuery(breakpoints.lg);

	useEffect(() => {
		let active = true;
		const stored = loadPanelSession();
		if (!stored) {
			replaceWith(`${PANEL_LOGIN}?next=${encodeURIComponent(currentPath())}`);
			return;
		}
		auth
			.getSession(stored.token)
			.then((session) => {
				if (!active) return;
				if (!session) {
					clearPanelSession();
					replaceWith(`${PANEL_LOGIN}?next=${encodeURIComponent(currentPath())}`);
					return;
				}
				if (session.user.role !== role) {
					replaceWith(roleHome[session.user.role]);
					return;
				}
				setState({ status: 'ready', user: session.user, token: stored.token });
			})
			.catch((error: unknown) => {
				if (!active) return;
				const offline = error instanceof ApiError && error.isNetworkError;
				setState({
					status: 'error',
					message: offline
						? 'No se pudo conectar con el servidor. Revisa tu conexión y recarga la página.'
						: 'No se pudo confirmar tu sesión. Recarga la página.',
				});
			});
		return () => {
			active = false;
		};
	}, [auth, role]);

	if (state.status === 'error') {
		return (
			<p role="alert" className="p-10 text-body">
				{state.message}
			</p>
		);
	}
	if (state.status === 'checking') {
		return <p className="sr-only">Cargando el panel…</p>;
	}

	async function signOut(token: string) {
		clearPanelSession();
		await auth.closeSession(token).catch(() => undefined);
		navigateTo(PANEL_LOGIN);
	}

	const nav = {
		org: orgName(state.user),
		items: menus[state.user.role],
		current,
		footer: (
			<button
				type="button"
				onClick={() => signOut(state.token)}
				className="flex h-11 w-full items-center gap-3 rounded-pill px-3 text-label font-normal text-text-muted hover:bg-tint hover:text-text [&_svg]:size-5"
			>
				<LogOut aria-hidden />
				Cerrar sesión
			</button>
		),
	};

	return (
		<DesktopShell sidebar={wide ? <Sidebar {...nav} /> : <PanelTopBar {...nav} />}>
			{children}
		</DesktopShell>
	);
}
