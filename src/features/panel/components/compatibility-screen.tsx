import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Badge } from '@/components/veridia/badge';
import { Button } from '@/components/veridia/button';
import { Callout } from '@/components/veridia/callout';
import { DataTable } from '@/components/veridia/data-table';
import { PageHeader } from '@/components/veridia/desktop-shell';
import { SelectField, TextAreaField } from '@/components/veridia/field';
import { currentSearch } from '@/lib/navigation';
import { compatibilityItems, type CompatibilityItem, type CompatibilityRule } from '@/mocks/panel-entity';
import { loadEntity, publishRule, publishedLabel, ruleFor} from '../entity';

export const COMPATIBILITY_PATH = '/panel/entidad/compatibilidad';

const itemIds = compatibilityItems.map((item) => item.id) as [CompatibilityItem, ...CompatibilityItem[]];
const itemOptions = compatibilityItems.map((item) => ({ value: item.id, label: item.label }));
const ruleOptions: Array<{ value: CompatibilityRule; label: string }> = [
	{ value: 'green', label: 'Verde · compatible' },
	{ value: 'red', label: 'Rojo · incompatible' },
];

const MIN_REASON = 10;

const formSchema = z
		.object({
			from: z.enum(itemIds),
			to: z.enum(itemIds),
			rule: z.enum(['green', 'red']),
			reason: z.string().trim().min(MIN_REASON, `Escribe el motivo del cambio (mínimo ${MIN_REASON} caracteres)`),
		})
			// Se compara con la tabla vigente, que cambia al publicar.
	.refine((values) => ruleFor(loadEntity(), values.from, values.to) !== values.rule, {
		path: ['rule'],
		message: 'Esa ya es la regla vigente para este par',
	});
type FormInput = z.input<typeof formSchema>;

function RuleBadge({ rule }: { rule: CompatibilityRule | null }) {
	if (rule === 'red') return <Badge variant="stop">Rojo</Badge>;
	if (rule === 'green') return <Badge variant="ok">Verde</Badge>;
	return <Badge variant="warn">Amarillo · falta regla</Badge>;
}

function isItem(value: string | null): value is CompatibilityItem {
	return itemIds.some((id) => id === value);
}

/** Par que llega desde una alerta de "falta regla" (A6). */
function initialPair(): { from: CompatibilityItem; to: CompatibilityItem } {
	const params = new URLSearchParams(currentSearch());
	const from = params.get('recibio');
	const to = params.get('recibir');
	return { from: isItem(from) ? from : 'kit', to: isItem(to) ? to : 'dinero' };
}

/** A4 · Tabla de compatibilidad. */
export function CompatibilityScreen() {
	const [state, setState] = useState(loadEntity);
	const [published, setPublished] = useState<number | null>(null);
	const form = useForm<FormInput>({
		resolver: zodResolver(formSchema),
		defaultValues: { ...initialPair(), rule: 'green', reason: '' },
	});
	const { errors } = form.formState;
	const { version } = state.compatibility;

	function onSubmit(values: FormInput) {
		const next = publishRule({ from: values.from, to: values.to, rule: values.rule, reason: values.reason.trim() });
		setState(next);
		setPublished(next.compatibility.version);
		form.reset({ from: values.from, to: values.to, rule: values.rule, reason: '' });
	}

	return (
		<>
			<PageHeader
				title="Tabla de compatibilidad"
				description="Qué apoyos puede acumular una misma persona. El semáforo la consulta en cada búsqueda, también sin señal."
			/>
			<div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
				<div className="flex min-w-0 flex-1 flex-col gap-4">
					<p className="text-label font-normal text-text-muted">
						<span className="font-semibold text-text">Versión {version}</span>
						<span className="ml-3">
							Publicada {publishedLabel(state) === 'hoy' ? 'hoy' : `el ${publishedLabel(state)}`} · definida por las
							entidades responsables de cada línea
						</span>
					</p>
					<DataTable<(typeof compatibilityItems)[number]>
						caption="Tabla de compatibilidad: filas, lo que ya recibió; columnas, lo que va a recibir"
						rows={compatibilityItems}
						getRowKey={(item) => item.id}
						columns={[
							{ header: 'Ya recibió ↓ / Va a recibir →', rowHeader: true, cell: (item) => item.label },
							...compatibilityItems.map((column) => ({
								header: column.label,
								cell: (row: (typeof compatibilityItems)[number]) => <RuleBadge rule={ruleFor(state, row.id, column.id)} />,
							})),
						]}
					/>
					<p className="text-label font-normal text-text-muted">Un par sin regla sale amarillo, nunca verde por defecto.</p>
				</div>

				<section
					aria-labelledby="proponer-cambio"
					className="flex w-full shrink-0 flex-col gap-4 rounded-xl bg-surface p-6 shadow-soft lg:w-panel"
				>
					<h2 id="proponer-cambio" className="text-status-title">
						Proponer cambio
					</h2>
					{published && (
						<Callout variant="info">
							<span role="status">
								Publicaste la versión {published}. Aplica desde ahora y queda en la bitácora de la veeduría.
							</span>
						</Callout>
					)}
					<form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
						<SelectField label="Ya recibió" options={itemOptions} {...form.register('from')} />
						<SelectField label="Va a recibir" options={itemOptions} {...form.register('to')} />
						<SelectField label="Regla" options={ruleOptions} error={errors.rule?.message} {...form.register('rule')} />
						<TextAreaField
							label="Motivo del cambio"
							placeholder="Norma o decreto que lo respalda"
							error={errors.reason?.message}
							{...form.register('reason')}
						/>
						<Button type="submit" variant="primary" block>
							Publicar versión {version + 1}
						</Button>
					</form>
					<p className="text-caption font-normal text-text-muted">
						Cada cambio crea una versión nueva, se publica, alerta a la veeduría y aplica solo hacia adelante.
					</p>
				</section>
			</div>
		</>
	);
}
