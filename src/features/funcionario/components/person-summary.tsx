import { documentTypes, type DocumentType, type ListEntry, type Support } from '../schemas';

interface DeliverySummaryProps {
	support: Support;
	quantity: number;
	/** En rojo la tarjeta dice "No se entrega" en vez de quién lo entrega. */
	blocked?: boolean;
}

/** "Por entregar hoy · Mercado · 1 · Alcaldía de Cali". */
export function DeliverySummary({ support, quantity, blocked = false }: DeliverySummaryProps) {
	return (
		<div className="flex items-center justify-between gap-3 rounded-lg bg-tint px-4 py-3.5">
			<span className="text-help text-text-muted">Por entregar hoy</span>
			<span className="flex flex-col items-end">
				<strong className="text-label font-semibold">
					{support.name} · {quantity}
				</strong>
				<span className="text-caption font-normal text-text-muted">{blocked ? 'No se entrega' : support.provider}</span>
			</span>
		</div>
	);
}

function documentLabel(type: DocumentType): string {
	return documentTypes.find((t) => t.value === type)?.label ?? type;
}

/** Documento y nombre enmascarados, y los apoyos que ya recibió. */
export function PersonSummary({ entry, documentType }: { entry: ListEntry; documentType: DocumentType }) {
	return (
		<>
			<dl className="flex flex-col gap-3 px-1 text-label">
				<div className="flex justify-between gap-3">
					<dt className="font-normal text-text-muted">Documento</dt>
					<dd className="font-semibold">
						{documentLabel(documentType)} {entry.maskedDocument}
					</dd>
				</div>
				<div className="flex justify-between gap-3">
					<dt className="font-normal text-text-muted">Nombre</dt>
					<dd className="font-semibold">{entry.maskedName}</dd>
				</div>
			</dl>
			<section className="flex flex-col gap-2">
				<h2 className="text-label">Apoyos recibidos en el pasado</h2>
				{entry.received.length === 0 ? (
					<p className="text-help text-text-muted">Ninguno</p>
				) : (
					<ul className="flex flex-col gap-2">
						{entry.received.map((record) => (
							<li
								key={`${record.supportId}-${record.date}`}
								className="flex items-center justify-between gap-3 rounded-md bg-surface px-4 py-3.5 text-help shadow-soft"
							>
								<span>
									{record.supportName} · {record.provider}
								</span>
								<span className="text-text-muted">{record.date}</span>
							</li>
						))}
					</ul>
				)}
			</section>
		</>
	);
}
