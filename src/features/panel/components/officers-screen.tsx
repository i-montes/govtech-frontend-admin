import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Badge } from '@/components/veridia/badge';
import { Button } from '@/components/veridia/button';
import { Callout } from '@/components/veridia/callout';
import { DataTable } from '@/components/veridia/data-table';
import { PageHeader } from '@/components/veridia/desktop-shell';
import { SelectField, TextField } from '@/components/veridia/field';
import type { Officer } from '@/mocks/panel-entity';
import {
	changeOfficerPhone,
	createOfficer,
	loadEntity,
	updateOfficer,
	type EntityState,
	type OfficerAction,
} from '../entity';

export const OFFICERS_PATH = '/panel/entidad/funcionarios';

const phone = z
	.string()
	.transform((value) => value.replace(/\s/g, ''))
	.pipe(z.string().regex(/^3\d{9}$/, 'Escribe un celular de 10 dígitos que empiece por 3'));

const createSchema = z.object({
	name: z
		.string()
		.trim()
		.regex(/^\S+(\s+\S+)+$/, 'Escribe nombre y apellido'),
	// Pendiente backend: el documento se envía al crear la cuenta; la pantalla no lo guarda.
	document: z.string().trim().regex(/^\d{3,20}$/, 'Escribe la cédula, solo números'),
	phone,
	pointId: z.string().min(1, 'Elige el punto de entrega'),
	supportId: z.string().min(1, 'Elige el apoyo que entrega'),
});
type CreateInput = z.input<typeof createSchema>;
type CreateOutput = z.output<typeof createSchema>;

const phoneSchema = z.object({ phone });
type PhoneInput = z.input<typeof phoneSchema>;
type PhoneOutput = z.output<typeof phoneSchema>;

const statusBadge: Record<Officer['status'], ReactNode> = {
	active: <Badge variant="ok">Activo</Badge>,
	blocked: <Badge variant="warn">Bloqueado: 3 intentos</Badge>,
	inactive: <Badge variant="none">Desactivado</Badge>,
};

const actionDone: Record<OfficerAction, string> = {
	deactivate: 'Desactivaste a',
	unblock: 'Desbloqueaste a',
	reactivate: 'Reactivaste a',
};

function ActionLink({ children, onClick, label }: { children: ReactNode; onClick: () => void; label: string }) {
	return (
		<button
			type="button"
			aria-label={label}
			onClick={onClick}
			className="min-h-11 text-left font-semibold text-brand-blue hover:underline hover:underline-offset-4"
		>
			{children}
		</button>
	);
}

function CreateOfficerForm({ state, onCreated }: { state: EntityState; onCreated: (officer: Officer) => void }) {
	const form = useForm<CreateInput, unknown, CreateOutput>({
		resolver: zodResolver(createSchema),
		defaultValues: { name: '', document: '', phone: '', pointId: '', supportId: '' },
	});
	const { errors } = form.formState;
	// Solo entregas en especie en el punto: los apoyos en dinero van a billetera.
	const supports = state.supports.filter((s) => s.active && s.mode === 'units');

	return (
		<form
			noValidate
			onSubmit={form.handleSubmit((values) => {
				onCreated(createOfficer({ name: values.name, phone: values.phone, pointId: values.pointId, supportId: values.supportId }));
				form.reset();
			})}
			className="flex flex-col gap-4"
		>
			<TextField label="Nombre completo" autoComplete="off" error={errors.name?.message} {...form.register('name')} />
			<TextField
				label="Tipo y número de documento"
				placeholder="Cédula · solo números"
				inputMode="numeric"
				autoComplete="off"
				error={errors.document?.message}
				{...form.register('document')}
			/>
			<TextField
				label="Celular registrado"
				placeholder="300 000 0000"
				inputMode="tel"
				autoComplete="off"
				error={errors.phone?.message}
				{...form.register('phone')}
			/>
			<SelectField
				label="Punto de entrega"
				error={errors.pointId?.message}
				options={[{ value: '', label: 'Selecciona' }, ...state.points.map((p) => ({ value: p.id, label: p.name }))]}
				{...form.register('pointId')}
			/>
			<SelectField
				label="Apoyo que entrega"
				error={errors.supportId?.message}
				options={[{ value: '', label: 'Selecciona' }, ...supports.map((s) => ({ value: s.id, label: s.name }))]}
				{...form.register('supportId')}
			/>
			<p className="text-caption font-normal text-text-muted">
				Sin contraseña: entra con documento, fecha de expedición y un código que llega solo a este celular. Si pierde
				el celular, desactívalo aquí.
			</p>
			<Button type="submit" variant="primary" block>
				Crear funcionario
			</Button>
		</form>
	);
}

function ChangePhoneForm({ officer, onDone, onCancel }: { officer: Officer; onDone: () => void; onCancel: () => void }) {
	const form = useForm<PhoneInput, unknown, PhoneOutput>({
		resolver: zodResolver(phoneSchema),
		defaultValues: { phone: '' },
	});
	return (
		<form
			noValidate
			onSubmit={form.handleSubmit((values) => {
				changeOfficerPhone(officer.id, values.phone);
				onDone();
			})}
			className="flex flex-col gap-4"
		>
			<p className="text-label font-normal text-text-muted">
				Hoy entra desde el celular ···{officer.phoneLast4}. Al guardar, ese celular deja de servir de inmediato.
			</p>
			<TextField
				label="Celular nuevo"
				placeholder="300 000 0000"
				inputMode="tel"
				autoComplete="off"
				error={form.formState.errors.phone?.message}
				{...form.register('phone')}
			/>
			<Button type="submit" variant="ink" block>
				Guardar celular
			</Button>
			<Button type="button" variant="ghost" block onClick={onCancel}>
				Cancelar
			</Button>
		</form>
	);
}

/** A5 · Funcionarios y celulares. */
export function OfficersScreen() {
	const [state, setState] = useState(loadEntity);
	const [changing, setChanging] = useState<Officer | null>(null);
	const [message, setMessage] = useState<string | null>(null);

	const pointName = (id: string) => state.points.find((p) => p.id === id)?.name.replace(/^Punto\s+/, '') ?? '';
	const supportName = (id: string) => state.supports.find((s) => s.id === id)?.name ?? '';

	function act(officer: Officer, action: OfficerAction) {
		setState(updateOfficer(officer.id, action));
		setChanging(null);
		setMessage(`${actionDone[action]} ${officer.name}. Queda en la bitácora.`);
	}

	function actions(officer: Officer) {
		const name = officer.name;
		if (officer.status === 'inactive') {
			return <ActionLink label={`Reactivar a ${name}`} onClick={() => act(officer, 'reactivate')}>Reactivar</ActionLink>;
		}
		return (
			<div className="flex flex-col items-start">
				{officer.status === 'blocked' ? (
					<ActionLink label={`Desbloquear a ${name}`} onClick={() => act(officer, 'unblock')}>
						Desbloquear
					</ActionLink>
				) : (
					<ActionLink
						label={`Cambiar celular de ${name}`}
						onClick={() => {
							setMessage(null);
							setChanging(officer);
						}}
					>
						Cambiar celular
					</ActionLink>
				)}
				<ActionLink label={`Desactivar a ${name}`} onClick={() => act(officer, 'deactivate')}>
					Desactivar
				</ActionLink>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
			<div className="flex min-w-0 flex-1 flex-col gap-5">
				<PageHeader
					title="Funcionarios"
					description="Personas autorizadas para entregar. Cada una entra solo desde el celular que registres aquí."
				/>
				<DataTable<Officer>
					caption="Funcionarios de la entidad"
					rows={state.officers}
					getRowKey={(o) => o.id}
					columns={[
						{ header: 'Nombre', rowHeader: true, className: 'whitespace-normal', cell: (o) => o.name },
						{ header: 'Punto · apoyo', className: 'whitespace-normal', cell: (o) => `${pointName(o.pointId)} · ${supportName(o.supportId)}` },
						{ header: 'Celular', cell: (o) => `***${o.phoneLast4}` },
						{ header: 'Estado', cell: (o) => statusBadge[o.status] },
						{ header: 'Sin confirmar', numeric: true, className: 'whitespace-normal', cell: (o) => (o.status === 'inactive' ? '—' : o.unconfirmed) },
						{ header: 'Acciones', cell: actions },
					]}
				/>
				<p className="text-label font-normal text-text-muted">
					Solo aplica a entregas en especie en el punto. Desbloquear, cambiar celular o desactivar queda en la bitácora
					que ve la veeduría.
				</p>
			</div>

			<section
				aria-labelledby="panel-funcionario"
				className="flex w-full shrink-0 flex-col gap-4 rounded-xl bg-surface p-6 shadow-soft lg:w-panel"
			>
				<h2 id="panel-funcionario" className="text-status-title">
					{changing ? `Cambiar celular de ${changing.name}` : 'Crear funcionario'}
				</h2>
				{message && (
					<Callout variant="info">
						<span role="status">{message}</span>
					</Callout>
				)}
				{changing ? (
					<ChangePhoneForm
						key={changing.id}
						officer={changing}
						onCancel={() => setChanging(null)}
						onDone={() => {
							setState(loadEntity());
							setMessage(`Cambiaste el celular de ${changing.name}. Queda en la bitácora.`);
							setChanging(null);
						}}
					/>
				) : (
					<CreateOfficerForm
						state={state}
						onCreated={(officer) => {
							setState(loadEntity());
							setMessage(`Creaste a ${officer.name} (${officer.id}). Ya puede entrar desde ···${officer.phoneLast4}.`);
						}}
					/>
				)}
			</section>
		</div>
	);
}
