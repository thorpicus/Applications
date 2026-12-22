import type { ReactNode } from "react";

interface TimerRingProps {
	/** how much of the step has gone, 0 to 1; null for a stopwatch (the ring stays full) */
	progress: number | null;
	/** the ring's colour: a CSS colour or variable */
	color: string;
	children: ReactNode;
	size?: number;
}

/** A ring that empties as a step runs down, with the time in the middle. */
export function TimerRing({ progress, color, children, size = 280 }: TimerRingProps) {
	const stroke = 12;
	const radius = (size - stroke) / 2;
	const circumference = 2 * Math.PI * radius;
	const left = progress === null ? 1 : 1 - Math.min(1, Math.max(0, progress));
	return (
		<div className="relative mx-auto aspect-square w-full" style={{ maxWidth: size }}>
			<svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90" aria-hidden="true">
				<circle
					cx={size / 2}
					cy={size / 2}
					r={radius}
					fill="none"
					stroke="var(--muted)"
					strokeWidth={stroke}
				/>
				<circle
					cx={size / 2}
					cy={size / 2}
					r={radius}
					fill="none"
					stroke={color}
					strokeWidth={stroke}
					strokeLinecap="round"
					strokeDasharray={circumference}
					strokeDashoffset={circumference * (1 - left)}
					style={{ transition: "stroke-dashoffset 0.1s linear" }}
				/>
			</svg>
			<div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-center">
				{children}
			</div>
		</div>
	);
}
