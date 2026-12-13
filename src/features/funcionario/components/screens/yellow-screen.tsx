import { Button } from '@/components/veridia/button';
import { TextField } from '@/components/veridia/field';
import { OptionList } from '@/components/veridia/option';
import { StatusCard } from '@/components/veridia/status-card';
import { getWorkday } from '../../data';
import type { SemaforoResult } from '../../semaforo';
import { useFuncionarioStore } from '../../store';
import { useLookup } from '../../use-lookup';
import { DeliverySummary } from '../person-summary';
import { ScreenFrame } from '../screen-frame';

export const yellowReasons = [
	{ value: 'receipt', label: 'Mostró el comprobante y es otro tipo de apoyo' },
	{ value: 'id-checked', label: 'Revisé el documento original y coincide' },
	{ value: 'other', label: 'Otro (escribir)' },
] as const;

type YellowReason = (typeof yellowReasons)[number]['value'];

/** El motivo escrito debe decir algo: la veeduría lo revisa. */
const MIN_OTHER_LENGTH = 5;

function warnText(result: SemaforoResult, supportName: string): string {
	if (result.status === 'warn' && result.reason === 'no-rule') {
		const { supportName: received, provider, date } = result.record;
		return `Ya recibió un ${received} (${provider}, ${date}) y no hay una regla que diga si es compatible con un ${supportName}.`;
	}
	return 'Temis no está segura de la identidad: el nombre y el celular se parecen a otro registro.';
}

/** F09 · Semáforo amarillo. Con el motivo elegido se ve como F09b. */
export function YellowScreen() {
	const yellow = useFuncionarioStore((s) => s.yellow);
	const yellowUsed = useFuncionarioStore((s) => s.yellowUsed);
	const setYellow = useFuncionarioStore((s) => s.setYellow);
	const navigate = useFuncionarioStore((s) => s.navigate);
	const current = useLookup();
	const { support, quantityPerPerson, yellowCap } = getWorkday();
	if (!current) return null;

	const capReached = yellowUsed >= yellowCap;
	const otherMissing = yellow.reason === 'other' && yellow.otherText.trim().length < MIN_OTHER_LENGTH;
	const canDeliver = yellow.reason !== null && !otherMissing && !capReached;

	return (
		<ScreenFrame
			back={{ label: 'Nueva búsqueda', fallback: 'F07' }}
			footer={
				<>
					<Button variant="primary" block onClick={() => navigate('F14')} disabled={!canDeliver}>
						Entregar con alerta
					</Button>
					<Button block onClick={() => navigate('F06', { replace: true })}>
						No entregar
					</Button>
					<button
						type="button"
						onClick={() => navigate('F11')}
						className="mx-auto min-h-tap px-4 text-label font-semibold text-brand-blue hover:underline hover:underline-offset-4"
					>
						Reportar un error en los datos
					</button>
				</>
			}
		>
			<StatusCard status="warn" title="Revisa antes de entregar">
				{warnText(current.result, support.name)}
			</StatusCard>
			<DeliverySummary support={support} quantity={quantityPerPerson} />

			<section className="flex flex-col gap-2">
				<h2 className="text-label">¿Por qué vas a entregar?</h2>
				<OptionList<YellowReason>
					label="¿Por qué vas a entregar?"
					options={yellowReasons}
					value={(yellow.reason as YellowReason | null) ?? null}
					onValueChange={(reason) => setYellow({ reason })}
				/>
				{yellow.reason === 'other' && (
					<TextField
						label="Escribe el motivo"
						value={yellow.otherText}
						onChange={(event) => setYellow({ otherText: event.target.value })}
						maxLength={200}
						autoFocus
						help={otherMissing ? `Escribe al menos ${MIN_OTHER_LENGTH} caracteres.` : undefined}
					/>
				)}
			</section>

			{capReached ? (
				<p className="text-help font-semibold text-stop">Llegaste al tope de amarillos de hoy</p>
			) : (
				<p className="text-help text-text-muted">Todas las entregas en amarillo las revisa la veeduría.</p>
			)}
		</ScreenFrame>
	);
}
