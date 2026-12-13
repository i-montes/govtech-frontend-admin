import type { ReactNode } from 'react';

import { ConnectionChip } from '@/components/veridia/connection-chip';
import { MobileHeader, MobileShell } from '@/components/veridia/mobile-shell';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { useFuncionarioStore } from '../store';
import { useBack } from '../use-back';
import type { ScreenId } from '../screens';

interface ScreenFrameProps {
	children: ReactNode;
	footer?: ReactNode;
	/** Pantalla interna: botón de volver con su texto ("Volver", "Nueva búsqueda", "Jornada"). */
	back?: { label: string; fallback: ScreenId };
}

/** Marco de cada pantalla: header con símbolo o volver, chip de conexión y pie con acciones. */
export function ScreenFrame({ children, footer, back }: ScreenFrameProps) {
	const online = useOnlineStatus();
	const pendingCount = useFuncionarioStore((s) => s.pending.length);
	const goBack = useBack();

	return (
		<MobileShell
			header={
				<MobileHeader
					back={back && { label: back.label, showLabel: true, onClick: () => goBack(back.fallback) }}
					end={<ConnectionChip online={online} pending={pendingCount} />}
				/>
			}
			footer={footer}
		>
			{children}
		</MobileShell>
	);
}
