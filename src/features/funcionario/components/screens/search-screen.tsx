import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Button } from '@/components/veridia/button';
import { TextField } from '@/components/veridia/field';
import { HeroCard, HeroKicker, HeroTitle } from '@/components/veridia/hero-card';
import { Segmented } from '@/components/veridia/segmented';
import { evaluate, findEntryKey, getWorkday } from '../../data';
import { documentTypes, searchSchema, type SearchInput } from '../../schemas';
import type { ScreenId } from '../../screens';
import type { SemaforoResult } from '../../semaforo';
import { useFuncionarioStore } from '../../store';
import { ScreenFrame } from '../screen-frame';

const resultScreen: Record<SemaforoResult['status'], ScreenId> = {
	ok: 'F08',
	warn: 'F09',
	stop: 'F10',
	none: 'F12',
};

/** F07 · Buscar comerciante en la lista guardada en el celular. */
export function SearchScreen() {
	const setLookup = useFuncionarioStore((s) => s.setLookup);
	const navigate = useFuncionarioStore((s) => s.navigate);
	const { point, support } = getWorkday();

	const form = useForm<SearchInput>({
		resolver: zodResolver(searchSchema),
		defaultValues: { documentType: 'CC', documentNumber: '' },
	});
	const { errors, isSubmitting } = form.formState;
	const documentType = form.watch('documentType');

	async function onSubmit(values: SearchInput) {
		const entryKey = await findEntryKey(values);
		setLookup({ ...values, entryKey });
		navigate(resultScreen[evaluate(entryKey).result.status]);
	}

	return (
		<ScreenFrame
			back={{ label: 'Jornada', fallback: 'F06' }}
			footer={
				<Button variant="primary" block type="submit" form="search-form" disabled={isSubmitting}>
					Consultar
				</Button>
			}
		>
			<HeroCard className="gap-1">
				<HeroKicker>
					{support.name} · {point.name}
				</HeroKicker>
				<HeroTitle accent="a entregar?">¿A quién le vas</HeroTitle>
			</HeroCard>

			<form id="search-form" noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
				<fieldset className="flex flex-col gap-2">
					<legend className="mb-2 text-label font-medium">Tipo de documento</legend>
					<Controller
						control={form.control}
						name="documentType"
						render={({ field }) => (
							<Segmented label="Tipo de documento" options={documentTypes} value={field.value} onValueChange={field.onChange} />
						)}
					/>
				</fieldset>
				<TextField
					label="Número de documento"
					placeholder={documentType === 'CC' ? 'Solo números' : 'Letras y números'}
					inputMode={documentType === 'CC' ? 'numeric' : 'text'}
					autoComplete="off"
					error={errors.documentNumber?.message}
					{...form.register('documentNumber')}
				/>
			</form>
			<p className="text-help text-text-muted">El semáforo usa la lista guardada en el celular: funciona sin señal.</p>
		</ScreenFrame>
	);
}
