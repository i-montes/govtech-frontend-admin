import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { SWRConfig } from 'swr';

/** Render con una caché de SWR nueva, para que las pruebas no compartan datos entre sí. */
export function renderWithSWR(ui: ReactElement, options?: RenderOptions) {
	const Wrapper = ({ children }: { children: ReactNode }) => (
		<SWRConfig value={{ provider: () => new Map() }}>{children}</SWRConfig>
	);
	return render(ui, { wrapper: Wrapper, ...options });
}
