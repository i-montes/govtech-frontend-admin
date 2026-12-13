import { AdminLogScreen } from './admin-log-screen';
import { CaseScreen } from './case-screen';
import { ChargeScreen } from './charge-screen';
import { COMPATIBILITY_PATH, CompatibilityScreen } from './compatibility-screen';
import { DecisionReviewScreen, DecisionsScreen } from './decisions-screen';
import { DuplicateScreen } from './duplicate-screen';
import { ENTITY_ALERTS_PATH, EntityAlertsScreen } from './entity-alerts-screen';
import { INBOX_PATH, InboxScreen } from './inbox-screen';
import { LIST_PATH, ListScreen } from './list-screen';
import { OFFICERS_PATH, OfficersScreen } from './officers-screen';
import { PanelShell } from './panel-shell';
import { PaymentResultScreen } from './payment-result-screen';
import { PaymentReviewScreen } from './payment-review-screen';
import { PAYMENTS_PATH, PaymentsScreen } from './payments-screen';
import { PointFormScreen } from './point-form-screen';
import { CallScreen, SampleScreen } from './sample-screen';
import { SupportFormScreen } from './support-form-screen';
import { SUPPORTS_PATH, SupportsScreen } from './supports-screen';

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

export function InboxPage() {
	return (
		<PanelShell role="veeduria" current={INBOX_PATH}>
			<InboxScreen />
		</PanelShell>
	);
}

export function CasePage() {
	return (
		<PanelShell role="veeduria" current={INBOX_PATH}>
			<CaseScreen />
		</PanelShell>
	);
}

export function ChargePage() {
	return (
		<PanelShell role="veeduria" current={INBOX_PATH}>
			<ChargeScreen />
		</PanelShell>
	);
}

export function SupportsPage() {
	return (
		<PanelShell role="entidad" current={SUPPORTS_PATH}>
			<SupportsScreen />
		</PanelShell>
	);
}

export function SupportFormPage() {
	return (
		<PanelShell role="entidad" current={SUPPORTS_PATH}>
			<SupportFormScreen />
		</PanelShell>
	);
}

export function PointFormPage() {
	return (
		<PanelShell role="entidad" current={SUPPORTS_PATH}>
			<PointFormScreen />
		</PanelShell>
	);
}

export function CompatibilityPage() {
	return (
		<PanelShell role="entidad" current={COMPATIBILITY_PATH}>
			<CompatibilityScreen />
		</PanelShell>
	);
}

export function OfficersPage() {
	return (
		<PanelShell role="entidad" current={OFFICERS_PATH}>
			<OfficersScreen />
		</PanelShell>
	);
}

export function EntityAlertsPage() {
	return (
		<PanelShell role="entidad" current={ENTITY_ALERTS_PATH}>
			<EntityAlertsScreen />
		</PanelShell>
	);
}

export function DecisionsPage() {
	return (
		<PanelShell role="veeduria" current={INBOX_PATH}>
			<DecisionsScreen />
		</PanelShell>
	);
}

export function DecisionReviewPage() {
	return (
		<PanelShell role="veeduria" current={INBOX_PATH}>
			<DecisionReviewScreen />
		</PanelShell>
	);
}

export function SamplePage() {
	return (
		<PanelShell role="veeduria" current={INBOX_PATH}>
			<SampleScreen />
		</PanelShell>
	);
}

export function CallPage() {
	return (
		<PanelShell role="veeduria" current={INBOX_PATH}>
			<CallScreen />
		</PanelShell>
	);
}

export function AdminLogPage() {
	return (
		<PanelShell role="veeduria" current={INBOX_PATH}>
			<AdminLogScreen />
		</PanelShell>
	);
}
