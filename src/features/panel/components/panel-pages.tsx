import { DuplicateScreen } from './duplicate-screen';
import { LIST_PATH, ListScreen } from './list-screen';
import { PanelShell } from './panel-shell';
import { PaymentResultScreen } from './payment-result-screen';
import { PaymentReviewScreen } from './payment-review-screen';
import { PAYMENTS_PATH, PaymentsScreen } from './payments-screen';

/* Una isla por página de Astro: el marco con su sesión y rol, y la pantalla. */

export function PaymentsPage() {
	return (
		<PanelShell role="entidad" current={PAYMENTS_PATH}>
			<PaymentsScreen />
		</PanelShell>
	);
}

export function PaymentReviewPage() {
	return (
		<PanelShell role="entidad" current={PAYMENTS_PATH}>
			<PaymentReviewScreen />
		</PanelShell>
	);
}

export function PaymentResultPage() {
	return (
		<PanelShell role="entidad" current={PAYMENTS_PATH}>
			<PaymentResultScreen />
		</PanelShell>
	);
}

export function ListPage() {
	return (
		<PanelShell role="entidad" current={LIST_PATH}>
			<ListScreen />
		</PanelShell>
	);
}

export function DuplicatePage() {
	return (
		<PanelShell role="entidad" current={LIST_PATH}>
			<DuplicateScreen />
		</PanelShell>
	);
}
