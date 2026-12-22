// Breath-hold tables, as freedivers train them on dry land. A table is rounds of breathing (rest) then holding.
//
// CO₂ table: the hold stays the same (about half your personal best) while the rest before it shrinks each
// round, so carbon dioxide builds up from one hold to the next. It trains tolerance of the urge to breathe.
//
// O₂ table: the rest stays the same (two minutes) while the hold grows each round, up to about 80% of your
// personal best. It trains the body to cope with less oxygen.
//
// Every time here is in seconds.

export interface Round {
	/** breathing before the hold */
	rest: number;
	hold: number;
}

export type TableKind = "co2" | "o2" | "custom";

export interface Co2Options {
	rounds: number;
	/** each hold, as a share of the personal best */
	holdShare: number;
	/** the first round's rest */
	startRest: number;
	/** how much shorter each round's rest is than the one before */
	restStep: number;
	/** the shortest rest */
	minRest: number;
}

export interface O2Options {
	rounds: number;
	/** every round's rest */
	rest: number;
	/** the first hold, as a share of the personal best */
	startShare: number;
	/** the last hold, as a share of the personal best */
	endShare: number;
}

export const DEFAULT_CO2: Co2Options = {
	rounds: 8,
	holdShare: 0.5,
	startRest: 120,
	restStep: 15,
	minRest: 15,
};
export const DEFAULT_O2: O2Options = { rounds: 8, rest: 120, startShare: 0.4, endShare: 0.8 };

/** No table should ask for a hold longer than this share of the personal best. */
const MAX_SAFE_SHARE = 0.8;

/** Tables are counted in 5 second steps: easier to read and to remember. */
const roundTo5 = (seconds: number) => Math.max(5, Math.round(seconds / 5) * 5);

export function co2Table(pb: number, options: Co2Options = DEFAULT_CO2): Round[] {
	const hold = roundTo5(pb * Math.min(options.holdShare, MAX_SAFE_SHARE));
	return Array.from({ length: options.rounds }, (_, i) => ({
		rest: Math.max(options.minRest, options.startRest - i * options.restStep),
		hold,
	}));
}

export function o2Table(pb: number, options: O2Options = DEFAULT_O2): Round[] {
	const start = Math.min(options.startShare, MAX_SAFE_SHARE);
	const end = Math.min(Math.max(options.endShare, start), MAX_SAFE_SHARE);
	const last = Math.max(1, options.rounds - 1);
	return Array.from({ length: options.rounds }, (_, i) => ({
		rest: options.rest,
		hold: roundTo5(pb * (start + ((end - start) * i) / last)),
	}));
}

/** How long a table takes, from the first breath to the end of the last hold. */
export function tableDuration(rounds: Round[]): number {
	return rounds.reduce((sum, round) => sum + round.rest + round.hold, 0);
}

/** The rounds whose hold is longer than is safe for this personal best (none when no best is known). */
export function unsafeRounds(rounds: Round[], pb: number | null): number[] {
	if (!pb) return [];
	const limit = pb * MAX_SAFE_SHARE;
	return rounds.flatMap((round, i) => (round.hold > limit ? [i] : []));
}

/** The table a custom one starts from: a short CO₂ table for this best, or a gentle one with none. */
export function starterRounds(pb: number | null): Round[] {
	return co2Table(pb ?? 60, { ...DEFAULT_CO2, rounds: 4 });
}
