import { useId, type ComponentProps, type ReactNode } from 'react';
import { ChevronDown, Search } from 'lucide-react';

import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

const controlClasses =
	'h-field rounded-md border-[1.5px] border-border-strong bg-surface px-4 text-body text-text placeholder:text-text-muted focus-visible:border-brand-blue focus-visible:ring-4 focus-visible:ring-tint focus-visible:outline-none aria-invalid:border-stop aria-invalid:ring-0 md:text-body';

interface FieldFrameProps {
	id: string;
	label: string;
	/** Ayuda bajo el campo. Con `error`, se muestra en rojo en su lugar. */
	help?: ReactNode;
	error?: ReactNode;
	children: ReactNode;
	className?: string;
}

function FieldFrame({ id, label, help, error, children, className }: FieldFrameProps) {
	const message = error ?? help;
	return (
		<Field data-invalid={Boolean(error)} className={cn('gap-2 data-[invalid=true]:text-text', className)}>
			<FieldLabel htmlFor={id} className="text-label font-medium text-text">
				{label}
			</FieldLabel>
			{children}
			{message && (
				<FieldDescription id={`${id}-msg`} className={cn('text-help text-text-muted', error && 'text-stop')}>
					{message}
				</FieldDescription>
			)}
		</Field>
	);
}

interface TextFieldProps extends Omit<ComponentProps<'input'>, 'id'> {
	label: string;
	help?: ReactNode;
	error?: ReactNode;
	id?: string;
}

/** Campo de texto: etiqueta siempre visible, el placeholder solo da formato. */
export function TextField({ label, help, error, id, className, ...props }: TextFieldProps) {
	const autoId = useId();
	const fieldId = id ?? autoId;
	return (
		<FieldFrame id={fieldId} label={label} help={help} error={error} className={className}>
			<Input
				id={fieldId}
				aria-invalid={Boolean(error) || undefined}
				aria-describedby={error || help ? `${fieldId}-msg` : undefined}
				className={controlClasses}
				{...props}
			/>
		</FieldFrame>
	);
}

interface TextAreaFieldProps extends Omit<ComponentProps<'textarea'>, 'id'> {
	label: string;
	help?: ReactNode;
	error?: ReactNode;
	id?: string;
}

/** Texto largo: motivos, notas de auditoría y respuestas del panel. */
export function TextAreaField({ label, help, error, id, className, ...props }: TextAreaFieldProps) {
	const autoId = useId();
	const fieldId = id ?? autoId;
	return (
		<FieldFrame id={fieldId} label={label} help={help} error={error} className={className}>
			<Textarea
				id={fieldId}
				aria-invalid={Boolean(error) || undefined}
				aria-describedby={error || help ? `${fieldId}-msg` : undefined}
				className={cn(controlClasses, 'h-auto min-h-24 py-3 md:text-body')}
				{...props}
			/>
		</FieldFrame>
	);
}

interface SelectFieldProps extends Omit<ComponentProps<'select'>, 'id'> {
	label: string;
	options: ReadonlyArray<{ value: string; label: string }>;
	help?: ReactNode;
	error?: ReactNode;
	id?: string;
}

/** Select nativo: en móvil abre el selector del sistema, que es lo más fácil de usar. */
export function SelectField({ label, options, help, error, id, className, ...props }: SelectFieldProps) {
	const autoId = useId();
	const fieldId = id ?? autoId;
	return (
		<FieldFrame id={fieldId} label={label} help={help} error={error} className={className}>
			<div className="relative">
				<select
					id={fieldId}
					aria-invalid={Boolean(error) || undefined}
					aria-describedby={error || help ? `${fieldId}-msg` : undefined}
					className={cn(controlClasses, 'w-full appearance-none pr-12')}
					{...props}
				>
					{options.map((option) => (
						<option key={option.value} value={option.value}>
							{option.label}
						</option>
					))}
				</select>
				<ChevronDown
					aria-hidden
					className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-text-muted"
				/>
			</div>
		</FieldFrame>
	);
}

interface SearchFieldProps extends ComponentProps<'input'> {
	/** Etiqueta para lectores de pantalla (la búsqueda no lleva etiqueta visible). */
	label: string;
	/** IconButton oscuro al lado: escanear o filtrar. */
	action?: ReactNode;
}

/** Búsqueda en pill con lupa (`.vd-search`). */
export function SearchField({ label, action, className, ...props }: SearchFieldProps) {
	return (
		<div className={cn('flex items-center gap-2', className)}>
			<label className="flex h-13 flex-1 items-center gap-3 rounded-pill border-[1.5px] border-border-strong bg-surface px-5 text-text-muted focus-within:border-brand-blue focus-within:ring-4 focus-within:ring-tint">
				<Search aria-hidden className="size-5 shrink-0" />
				<span className="sr-only">{label}</span>
				<input
					type="search"
					className="h-full min-w-0 flex-1 bg-transparent text-label font-normal text-text outline-none placeholder:text-text-muted focus-visible:outline-none"
					{...props}
				/>
			</label>
			{action}
		</div>
	);
}
