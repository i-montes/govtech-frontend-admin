import { useRef, useState, type PointerEvent } from 'react';

import { cn } from '@/lib/utils';

interface SignaturePadProps {
	label: string;
	signed: boolean;
	onSignedChange: (signed: boolean) => void;
}

/**
 * Firma con el dedo en un canvas. Sin librerías: solo trazos con eventos de puntero.
 * La imagen se sellará con la entrega en la Fase 5; hoy basta con saber que firmó.
 */
export function SignaturePad({ label, signed, onSignedChange }: SignaturePadProps) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const [drawing, setDrawing] = useState(false);

	function point(event: PointerEvent<HTMLCanvasElement>) {
		const canvas = event.currentTarget;
		const rect = canvas.getBoundingClientRect();
		const scaleX = rect.width ? canvas.width / rect.width : 1;
		const scaleY = rect.height ? canvas.height / rect.height : 1;
		return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
	}

	function start(event: PointerEvent<HTMLCanvasElement>) {
		event.currentTarget.setPointerCapture?.(event.pointerId);
		const context = event.currentTarget.getContext('2d');
		const { x, y } = point(event);
		if (context) {
			context.lineWidth = 3;
			context.lineCap = 'round';
			context.strokeStyle = getComputedStyle(event.currentTarget).color;
			context.beginPath();
			context.moveTo(x, y);
		}
		setDrawing(true);
	}

	function move(event: PointerEvent<HTMLCanvasElement>) {
		if (!drawing) return;
		const context = event.currentTarget.getContext('2d');
		const { x, y } = point(event);
		if (context) {
			context.lineTo(x, y);
			context.stroke();
		}
		if (!signed) onSignedChange(true);
	}

	function clear() {
		const canvas = canvasRef.current;
		canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
		onSignedChange(false);
	}

	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center justify-between">
				<span className="text-label">{label}</span>
				{signed && (
					<button type="button" onClick={clear} className="min-h-tap px-2 text-help font-semibold text-brand-blue">
						Borrar firma
					</button>
				)}
			</div>
			<div className="relative h-24 rounded-md border-[1.5px] border-dashed border-border-strong bg-surface">
				{!signed && (
					<span aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center text-help text-text-muted">
						Firma aquí con el dedo
					</span>
				)}
				<canvas
					ref={canvasRef}
					width={700}
					height={192}
					role="img"
					aria-label={signed ? `${label}: firmada` : `${label}: sin firmar. Firma aquí con el dedo`}
					onPointerDown={start}
					onPointerMove={move}
					onPointerUp={() => setDrawing(false)}
					onPointerLeave={() => setDrawing(false)}
					className={cn('size-full touch-none rounded-md text-text')}
				/>
			</div>
		</div>
	);
}
