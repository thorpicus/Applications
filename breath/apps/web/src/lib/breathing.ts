// Paced breathing: a rhythm of breathing in, holding full, breathing out and holding empty, in seconds.
// Used on its own (the Breathe page), and as a guide through a table's rests and the max hold's breathe-up.

export interface BreathPattern {
	id: string;
	name: string;
	description: string;
	inhale: number;
	holdIn: number;
	exhale: number;
	holdOut: number;
}

export const PATTERNS: BreathPattern[] = [
	{
		id: "relaxed",
		name: "Relaxed breathe-up",
		description:
			"Slow, easy breaths with an exhale twice as long as the inhale. Calms the heart rate before a hold. The usual breathe-up between rounds.",
		inhale: 4,
		holdIn: 0,
		exhale: 8,
		holdOut: 0,
	},
	{
		id: "box",
		name: "Box breathing",
		description: "Four even sides: in, hold, out, hold. Steadies attention and adds a little CO₂ load.",
		inhale: 4,
		holdIn: 4,
		exhale: 4,
		holdOut: 4,
	},
	{
		id: "coherent",
		name: "Coherent breathing",
		description:
			"About five and a half breaths a minute, in and out evenly. Brings heart-rate variability up.",
		inhale: 5.5,
		holdIn: 0,
		exhale: 5.5,
		holdOut: 0,
	},
	{
		id: "478",
		name: "4-7-8",
		description: "In for 4, hold for 7, out for 8. A long, slow exhale to wind down.",
		inhale: 4,
		holdIn: 7,
		exhale: 8,
		holdOut: 0,
	},
	{
		id: "reduced",
		name: "Reduced breathing",
		description:
			"Light, slow breaths through the nose with a pause after each exhale, keeping a slight air hunger. Builds CO₂ tolerance gently, between tables.",
		inhale: 3,
		holdIn: 0,
		exhale: 4,
		holdOut: 4,
	},
];

export type BreathPhase = "inhale" | "holdIn" | "exhale" | "holdOut";

export const PHASE_LABEL: Record<BreathPhase, string> = {
	inhale: "Breathe in",
	holdIn: "Hold",
	exhale: "Breathe out",
	holdOut: "Hold",
};

const ORDER: BreathPhase[] = ["inhale", "holdIn", "exhale", "holdOut"];

export function cycleLength(pattern: BreathPattern): number {
	return pattern.inhale + pattern.holdIn + pattern.exhale + pattern.holdOut;
}

export interface BreathPosition {
	phase: BreathPhase;
	/** how far through the phase, 0 to 1 */
	progress: number;
	/** ms left in the phase */
	remaining: number;
	/** how full the lungs are, 0 (empty) to 1 (full): what the guide's circle shows */
	fullness: number;
	/** cycles completed */
	cycle: number;
}

/** Where in the pattern this many milliseconds in is. */
export function breathAt(pattern: BreathPattern, elapsedMs: number): BreathPosition {
	const cycleMs = cycleLength(pattern) * 1000;
	const elapsed = Math.max(0, elapsedMs);
	const cycle = Math.floor(elapsed / cycleMs);
	let t = elapsed - cycle * cycleMs;
	for (const phase of ORDER) {
		const length = pattern[phase] * 1000;
		if (length <= 0) continue;
		if (t < length) {
			const progress = t / length;
			const fullness =
				phase === "inhale"
					? ease(progress)
					: phase === "holdIn"
						? 1
						: phase === "exhale"
							? 1 - ease(progress)
							: 0;
			return { phase, progress, remaining: length - t, fullness, cycle };
		}
		t -= length;
	}
	return { phase: "inhale", progress: 0, remaining: pattern.inhale * 1000, fullness: 0, cycle: cycle + 1 };
}

/** A gentle start and finish to each breath, as lungs fill and empty. */
function ease(x: number): number {
	return 0.5 - Math.cos(Math.PI * x) / 2;
}

export function patternById(id: string): BreathPattern | undefined {
	return PATTERNS.find((pattern) => pattern.id === id);
}

/** A pattern written out: "4 · 4 · 4 · 4" or "4 in · 8 out". */
export function patternSummary(pattern: BreathPattern): string {
	const parts = [`${pattern.inhale} in`];
	if (pattern.holdIn) parts.push(`${pattern.holdIn} hold`);
	parts.push(`${pattern.exhale} out`);
	if (pattern.holdOut) parts.push(`${pattern.holdOut} hold`);
	return parts.join(" · ");
}
