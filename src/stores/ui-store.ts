import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Estado global de UI (no datos del servidor: esos van en SWR).
 * Los stores de Zustand son módulos singleton y se comparten entre islas de Astro.
 */
type UiState = {
	sidebarOpen: boolean;
	toggleSidebar: () => void;
};

export const useUiStore = create<UiState>()(
	persist(
		(set) => ({
			sidebarOpen: true,
			toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
		}),
		{ name: 'ui' },
	),
);
