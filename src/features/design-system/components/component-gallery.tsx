import { useState, type ReactNode } from 'react';
import {
	Bell,
	CircleCheck,
	Circle,
	CircleDashed,
	CircleX,
	CloudUpload,
	CreditCard,
	History,
	House,
	List,
	Lock,
	Plus,
	ScanLine,
	ShieldCheck,
	SlidersHorizontal,
	TriangleAlert,
	Upload,
	User,
} from 'lucide-react';

import { Badge } from '@/components/veridia/badge';
import { BottomNav } from '@/components/veridia/bottom-nav';
import { Button, TextLink } from '@/components/veridia/button';
import { Callout } from '@/components/veridia/callout';
import { CodeInput } from '@/components/veridia/code-input';
import { ConnectionChip } from '@/components/veridia/connection-chip';
import { DataTable } from '@/components/veridia/data-table';
import { DesktopShell, PageHeader, Sidebar } from '@/components/veridia/desktop-shell';
import { SearchField, SelectField, TextField } from '@/components/veridia/field';
import { HeroCard, HeroHeader, HeroKicker, HeroMeta, HeroSheet, HeroTitle, HeroValue } from '@/components/veridia/hero-card';
import { IconButton } from '@/components/veridia/icon-button';
import { MobileHeader, MobileShell } from '@/components/veridia/mobile-shell';
import { OptionList } from '@/components/veridia/option';
import { QuickActions } from '@/components/veridia/quick-actions';
import { Segmented } from '@/components/veridia/segmented';
import { SidePanel } from '@/components/veridia/side-panel';
import { Overview, Stat } from '@/components/veridia/stat';
import { StatusCard } from '@/components/veridia/status-card';
import { Tabs } from '@/components/veridia/tabs';
import { Timeline } from '@/components/veridia/timeline';
import { Timer } from '@/components/veridia/timer';
import { useCountdown } from '@/hooks/use-countdown';

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
	return (
		<section aria-labelledby={id} className="flex flex-col gap-4">
			<h2 id={id} className="text-heading">
				{title}
			</h2>
			{children}
		</section>
	);
}

function Specimen({ name, children, className }: { name: string; children: ReactNode; className?: string }) {
	return (
		<div className="flex flex-col gap-3">
			<code className="text-help text-text-muted">{name}</code>
			<div className={className}>{children}</div>
		</div>
	);
}

const documentTypes = [
	{ value: 'cc', label: 'Cédula' },
	{ value: 'ce', label: 'Extranjería' },
	{ value: 'ppt', label: 'PPT' },
] as const;

const yellowReasons = [
	{ value: 'other-support', label: 'Mostró el comprobante y es otro tipo de apoyo' },
	{ value: 'id-checked', label: 'Revisé el documento original y coincide' },
	{ value: 'other', label: 'Otro (escribir)' },
] as const;

interface PaymentRow {
	code: string;
	document: string;
	support: string;
	amount: string;
	status: 'ok' | 'warn' | 'stop';
}

const paymentRows: PaymentRow[] = [
	{ code: 'RX-3P9A', document: '···· 4567', support: 'Mercado', amount: '120.000', status: 'ok' },
	{ code: 'RX-7K2F', document: '···· 0921', support: 'Kit de trabajo', amount: '85.000', status: 'warn' },
	{ code: 'RX-2M8Q', document: '···· 3310', support: 'Mercado', amount: '120.000', status: 'stop' },
];

const paymentStatus = {
	ok: { label: 'Se paga', icon: <CircleCheck aria-hidden /> },
	warn: { label: 'Con alerta', icon: <TriangleAlert aria-hidden /> },
	stop: { label: 'No se paga', icon: <CircleX aria-hidden /> },
} as const;

/** Galería de componentes de /design. Es una sola isla porque varios ejemplos tienen estado. */
export function ComponentGallery() {
	const [documentType, setDocumentType] = useState<(typeof documentTypes)[number]['value']>('cc');
	const [code, setCode] = useState('');
	const [errorCode, setErrorCode] = useState('48');
	const [reason, setReason] = useState<(typeof yellowReasons)[number]['value'] | null>('id-checked');
	const [countdownEndsAt] = useState(() => Date.now() + 299_000);
	const countdown = useCountdown(countdownEndsAt);

	return (
		<div className="flex flex-col gap-10">
			<Section id="g-button" title="1 · Button e IconButton">
				<div className="grid gap-6 md:grid-cols-2">
					<Specimen name="primary · block" className="max-w-97.5">
						<Button variant="primary" block>
							Verificar
						</Button>
					</Specimen>
					<Specimen name="secondary · ghost · danger" className="flex flex-wrap gap-3">
						<Button>Volver a la jornada</Button>
						<Button variant="ghost">Cancelar</Button>
						<Button variant="danger">No entregar</Button>
					</Specimen>
					<Specimen name="sm · link · disabled" className="flex flex-wrap items-center gap-3">
						<Button size="sm">Son distintas</Button>
						<Button size="sm" variant="ghost">
							Unificar
						</Button>
						<TextLink href="#g-button">Revisar</TextLink>
						<Button disabled>Entregar con alerta</Button>
					</Specimen>
					<Specimen name="IconButton · default · dark · on-hero" className="flex items-center gap-3">
						<IconButton label="Notificaciones">
							<Bell aria-hidden />
						</IconButton>
						<IconButton label="Filtrar" variant="dark">
							<SlidersHorizontal aria-hidden />
						</IconButton>
						<span className="rounded-pill bg-brand-ink p-2">
							<IconButton label="Bloquear app" variant="on-hero">
								<Lock aria-hidden />
							</IconButton>
						</span>
					</Specimen>
				</div>
			</Section>

			<Section id="g-field" title="2 · Field, Segmented, CodeInput, Timer y Option">
				<div className="grid gap-6 md:grid-cols-2">
					<Specimen name="TextField · error" className="flex max-w-97.5 flex-col gap-4">
						<TextField label="Número de documento" placeholder="Ej. 1234567890" inputMode="numeric" />
						<TextField label="Número de documento" defaultValue="12345" error="Datos incorrectos" />
					</Specimen>
					<Specimen name="SelectField · SearchField" className="flex max-w-97.5 flex-col gap-4">
						<SelectField label="Tipo de documento" options={documentTypes} defaultValue="cc" />
						<SearchField
							label="Buscar comerciante"
							placeholder="Número de documento"
							action={
								<IconButton label="Escanear documento" variant="dark">
									<ScanLine aria-hidden />
								</IconButton>
							}
						/>
					</Specimen>
					<Specimen name="Segmented" className="max-w-97.5">
						<Segmented label="Tipo de documento" options={documentTypes} value={documentType} onValueChange={setDocumentType} />
					</Specimen>
					<Specimen name="Timer · vencido" className="flex flex-col gap-4">
						<Timer label="El código vence en" seconds={countdown} help="Intento 1 de 3" />
						<Timer label="El código vence en" seconds={0} />
					</Specimen>
					<Specimen name="CodeInput · error" className="flex flex-col gap-6">
						<CodeInput label="Código de 4 dígitos" value={code} onChange={setCode} help="Intento 1 de 3" />
						<CodeInput label="Código de 4 dígitos" value={errorCode} onChange={setErrorCode} error help="Intento 2 de 3" />
					</Specimen>
					<Specimen name="OptionList" className="max-w-97.5">
						<OptionList label="¿Por qué vas a entregar?" options={yellowReasons} value={reason} onValueChange={setReason} />
					</Specimen>
				</div>
			</Section>

			<Section id="g-status" title="3 · StatusCard, Badge y ConnectionChip">
				<div className="grid gap-4 md:grid-cols-2">
					<StatusCard status="ok" title="No tiene apoyos incompatibles" headingLevel="h2">
						Puedes entregar con prueba de presencia.
					</StatusCard>
					<StatusCard status="warn" title="Revisa antes de entregar" headingLevel="h2">
						Ya recibió un Kit de trabajo (Privado, 5 dic) y no hay una regla que diga si es compatible con un Mercado.
					</StatusCard>
					<StatusCard status="stop" title="Ya tiene un apoyo incompatible" headingLevel="h2">
						No se entrega. No hay forma de saltar el rojo.
					</StatusCard>
					<StatusCard status="none" title="Sin historial" headingLevel="h2">
						Verificada en el punto.
					</StatusCard>
					<StatusCard status="stop" kicker="BLOQUEADO" title="Fallaste 3 veces" headingLevel="h2">
						Por seguridad tu usuario quedó bloqueado por un tiempo.
					</StatusCard>
				</div>
				<Specimen name="Badge · niveles de verificación y alertas" className="flex flex-wrap gap-2">
					<Badge variant="ok" icon={<CircleCheck aria-hidden />}>
						Confirmada
					</Badge>
					<Badge variant="none" icon={<Circle aria-hidden />}>
						Verificada en el punto
					</Badge>
					<Badge variant="dashed" icon={<CircleDashed aria-hidden />}>
						Declarada sin confirmar
					</Badge>
					<Badge variant="warn" icon={<TriangleAlert aria-hidden />}>
						Con alerta
					</Badge>
					<Badge variant="ink" icon={<ShieldCheck aria-hidden />}>
						Auditada
					</Badge>
					<Badge variant="stop">Abierta</Badge>
					<Badge variant="warn">Respondida</Badge>
					<Badge variant="ok">Auditada</Badge>
				</Specimen>
				<Specimen name="ConnectionChip · en línea · sin conexión" className="flex flex-wrap gap-3">
					<ConnectionChip online />
					<ConnectionChip online={false} />
					<ConnectionChip online={false} pending={2} />
				</Specimen>
			</Section>

			<Section id="g-hero" title="4 · HeroCard, Stat / Overview y QuickActions">
				<div className="grid gap-6 md:grid-cols-2">
					<Specimen name="HeroCard · resumen" className="max-w-97.5">
						<HeroCard>
							<HeroKicker>Jornada de hoy</HeroKicker>
							<HeroValue>24</HeroValue>
							<HeroMeta>entregas · Punto Centro</HeroMeta>
						</HeroCard>
					</Specimen>
					<Specimen name="HeroHeader + HeroSheet" className="max-w-97.5 overflow-hidden rounded-lg">
						<HeroHeader
							actions={
								<>
									<IconButton label="Volver" variant="on-hero">
										<House aria-hidden />
									</IconButton>
									<IconButton label="Notificaciones" variant="on-hero">
										<Bell aria-hidden />
									</IconButton>
								</>
							}
						>
							<HeroTitle accent="Mercado">Hoy entregas:</HeroTitle>
						</HeroHeader>
						<HeroSheet>
							<p className="text-help text-text-muted">El contenido sube en una hoja.</p>
						</HeroSheet>
					</Specimen>
					<Specimen name="Overview" className="max-w-97.5">
						<Overview
							title="Tu jornada"
							action={<TextLink href="#g-hero">Ver más</TextLink>}
							items={[
								{ label: 'Entregas hoy', value: '00' },
								{ label: 'Por enviar', value: '00' },
								{ label: 'Amarillos', value: '1' },
							]}
						/>
					</Specimen>
					<Specimen name="QuickActions" className="max-w-97.5">
						<QuickActions
							title="Accesos"
							actions={[
								{ label: 'Nueva entrega', icon: <Plus aria-hidden />, href: '#nueva', primary: true },
								{ label: 'Por enviar', icon: <CloudUpload aria-hidden />, href: '#pendientes' },
								{ label: 'Historial', icon: <History aria-hidden />, href: '#historial' },
								{ label: 'Bloquear', icon: <Lock aria-hidden />, href: '#bloquear' },
							]}
						/>
					</Specimen>
				</div>
				<Specimen name="Stat · action" className="flex flex-wrap gap-4">
					<Stat label="Personas en la lista" value="1.248" />
					<Stat label="Pagos listos" value="1.180" />
					<Stat label="Por revisar antes de pagar" value="68" action />
				</Specimen>
			</Section>

			<Section id="g-mobile" title="5 · MobileShell y BottomNav">
				<div className="w-97.5 overflow-hidden rounded-xl shadow-float">
					<MobileShell
						className="min-h-0"
						header={
							<MobileHeader
								end={
									<>
										<ConnectionChip online />
										<IconButton label="Bloquear app">
											<Lock aria-hidden />
										</IconButton>
									</>
								}
							/>
						}
						nav={
							<BottomNav
								current="#jornada"
								items={[
									{ label: 'Jornada', icon: <House aria-hidden />, href: '#jornada' },
									{ label: 'Pendientes por enviar', icon: <CloudUpload aria-hidden />, href: '#pendientes' },
									{ label: 'Historial del día', icon: <History aria-hidden />, href: '#historial' },
									{ label: 'Perfil', icon: <User aria-hidden />, href: '#perfil' },
								]}
							/>
						}
					>
						<span className="text-label font-normal text-text-muted">Punto Centro · Alcaldía de Cali</span>
						<h1 className="text-title">Hoy entregas: Mercado</h1>
						<HeroCard href="#g-mobile" className="flex-row items-center justify-between">
							<span className="flex flex-col gap-0.5">
								<HeroKicker>Siguiente persona</HeroKicker>
								<span className="text-[24px] font-semibold">Nueva entrega</span>
							</span>
							<span className="inline-flex size-13 items-center justify-center rounded-pill bg-surface text-brand-ink">
								<Plus aria-hidden className="size-6" />
							</span>
						</HeroCard>
					</MobileShell>
				</div>
				<div className="w-97.5 overflow-hidden rounded-xl shadow-float">
					<MobileShell
						className="min-h-0"
						header={<MobileHeader back={{ label: 'Nueva búsqueda', href: '#g-mobile', showLabel: true }} end={<ConnectionChip online />} />}
						footer={
							<>
								<Button variant="primary" block>
									Continuar
								</Button>
								<Button block>Cancelar</Button>
							</>
						}
					>
						<StatusCard status="ok" title="No tiene apoyos incompatibles" headingLevel="h2">
							Puedes entregar con prueba de presencia.
						</StatusCard>
					</MobileShell>
				</div>
			</Section>

			<Section id="g-desktop" title="6 · DesktopShell, Sidebar, DataTable, Tabs, Callout, Timeline y SidePanel">
				<p className="text-help text-text-muted">A 1440 px, el ancho del diseño del panel. Desliza para ver todo.</p>
				<div className="overflow-x-auto rounded-xl shadow-float">
					<DesktopShell
						className="min-h-0 w-[1440px]"
						sidebar={
							<Sidebar
								org="Alcaldía de Cali"
								current="#pagos"
								items={[
									{ label: 'Cargar listas', icon: <Upload aria-hidden />, href: '#cargar' },
									{ label: 'Pagos', icon: <CreditCard aria-hidden />, href: '#pagos' },
									{ label: 'Apoyos y puntos', icon: <List aria-hidden />, href: '#apoyos' },
									{ label: 'Compatibilidad', icon: <ShieldCheck aria-hidden />, href: '#compatibilidad' },
									{ label: 'Funcionarios', icon: <User aria-hidden />, href: '#funcionarios' },
									{ label: 'Alertas', icon: <TriangleAlert aria-hidden />, href: '#alertas' },
								]}
							/>
						}
					>
						<PageHeader
							title="Revisar antes de pagar"
							description="Ejemplo de composición con datos de muestra."
							back={{ label: 'Pagos', href: '#pagos' }}
							actions={<Button variant="ghost">Cancelar</Button>}
						/>
						<Tabs
							label="Bandeja"
							current="#alertas"
							items={[
								{ label: 'Alertas', href: '#alertas' },
								{ label: 'Decisiones', href: '#decisiones' },
								{ label: 'Muestra', href: '#muestra' },
								{ label: 'Bitácora', href: '#bitacora' },
							]}
						/>
						<div className="flex items-start gap-10">
							<div className="flex min-w-0 flex-1 flex-col gap-4">
								<DataTable
									caption="Pagos por revisar"
									rows={paymentRows}
									getRowKey={(row) => row.code}
									columns={[
										{ header: 'Persona', cell: (row) => row.code, rowHeader: true },
										{ header: 'Documento', cell: (row) => row.document },
										{ header: 'Apoyo', cell: (row) => row.support },
										{ header: 'Monto', cell: (row) => row.amount, numeric: true },
										{
											header: 'Estado',
											cell: (row) => (
												<Badge variant={row.status} icon={paymentStatus[row.status].icon}>
													{paymentStatus[row.status].label}
												</Badge>
											),
										},
										{ header: <span className="sr-only">Acción</span>, cell: () => <TextLink href="#g-desktop">Revisar</TextLink> },
									]}
								/>
								<Callout
									variant="masked"
									action={
										<Button size="sm" variant="ghost">
											Ver datos del comerciante
										</Button>
									}
								>
									Los datos personales están ocultos. Si el caso lo exige, pide verlos con un motivo: queda en la bitácora.
								</Callout>
							</div>
							<SidePanel label="Contexto del caso">
								<Callout variant="rule">
									<strong>Así se verá en el semáforo</strong>
									<span className="text-on-hero-muted">Rojo: ya tiene este apoyo u otro incompatible, de cualquier entidad.</span>
								</Callout>
								<Callout variant="info">La veeduría no edita entregas ni respuestas. Su decisión queda pública en el conteo agregado.</Callout>
								<div className="rounded-lg bg-surface p-5 shadow-soft">
									<Timeline
										events={[
											{ title: 'Entrega registrada con código verificado', meta: 'Mercado · funcionario F-012 · 9 dic 10:42' },
											{ title: 'WhatsApp de confirmación enviado', meta: '9 dic 10:43' },
											{ title: 'El comerciante respondió “No lo recibí”', meta: '9 dic 18:05' },
										]}
									/>
								</div>
							</SidePanel>
						</div>
					</DesktopShell>
				</div>
			</Section>
		</div>
	);
}
