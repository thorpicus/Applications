import { type BreathPattern, breathAt, PHASE_LABEL } from "@/lib/breathing";

interface BreathGuideProps {
	pattern: BreathPattern;
	/** ms since the guide started */
	elapsed: number;
	size?: number;
	/** shows the seconds left in each phase */
	showCount?: boolean;
}

/** A circle that grows as you breathe in and shrinks as you breathe out, with the phase in words. */
export function BreathGuide({ pattern, elapsed, size = 220, showCount = true }: BreathGuideProps) {
	const position = breathAt(pattern, elapsed);
	const scale = 0.45 + 0.55 * position.fullness;
	return (
		<div className="flex flex-col items-center gap-3">
			<div className="relative grid place-items-center" style={{ width: size, height: size }}>
				<div className="absolute inset-0 rounded-full border-2 border-dashed border-border" />
				<div
					className="breath-circle rounded-full"
					style={{
						width: size,
						height: size,
						transform: `scale(${scale})`,
						background:
							"radial-gradient(circle at 35% 35%, color-mix(in srgb, var(--breathe) 55%, white), var(--breathe))",
						opacity: 0.85,
					}}
				/>
				<div className="absolute text-center text-white drop-shadow">
					<div className="text-lg font-semibold">{PHASE_LABEL[position.phase]}</div>
					{showCount && (
						<div className="timer-figure text-2xl font-bold">{Math.ceil(position.remaining / 1000)}</div>
					)}
				</div>
			</div>
			<p className="sr-only" aria-live="polite">
				{PHASE_LABEL[position.phase]}
			</p>
		</div>
	);
}
