import { beforeEach, expect, test } from 'vitest';
import { useUiStore } from './ui-store';

beforeEach(() => {
	localStorage.clear();
	useUiStore.setState({ sidebarOpen: true });
});

test('toggleSidebar alterna el sidebar y lo persiste', () => {
	useUiStore.getState().toggleSidebar();

	expect(useUiStore.getState().sidebarOpen).toBe(false);
	expect(JSON.parse(localStorage.getItem('ui')!).state).toEqual({ sidebarOpen: false });
});
