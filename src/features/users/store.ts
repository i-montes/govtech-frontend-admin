import { create } from 'zustand';

// BORRADOR / EJEMPLO: estado de UI local de la feature (filtros, selección).
type UsersUiState = {
	search: string;
	setSearch: (search: string) => void;
};

export const useUsersUiStore = create<UsersUiState>()((set) => ({
	search: '',
	setSearch: (search) => set({ search }),
}));
