import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { useCountdown } from '@/hooks/use-countdown';
import { Timer } from './timer';

function Countdown({ endsAt }: { endsAt: number }) {
	return <Timer label="El código vence en" seconds={useCountdown(endsAt)} />;
}

describe('Timer', () => {
	afterEach(() => vi.useRealTimers());

	test.each([
		[299, '04:59'],
		[0, '00:00'],
		[-5, '00:00'],
		[3600, '1:00:00'],
		[7199, '1:59:59'],
	])('%i segundos se muestran como %s', (seconds, text) => {
		render(<Timer label="Vence en" seconds={seconds} />);
		expect(screen.getByRole('timer')).toHaveTextContent(`Vence en${text}`);
	});

	test('cuenta hacia atrás contra la hora de fin y se detiene en 00:00', () => {
		vi.useFakeTimers();
		render(<Countdown endsAt={Date.now() + 3000} />);
		expect(screen.getByRole('timer')).toHaveTextContent('00:03');

		act(() => vi.advanceTimersByTime(1000));
		expect(screen.getByRole('timer')).toHaveTextContent('00:02');

		act(() => vi.advanceTimersByTime(5000));
		expect(screen.getByRole('timer')).toHaveTextContent('00:00');
		expect(vi.getTimerCount()).toBe(0);
	});
});
