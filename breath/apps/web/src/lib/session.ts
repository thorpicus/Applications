import type { Round } from "./tables";

// The timer behind a table, as plain functions of the state and the time, so it can be tested and never drifts:
// a step ends when the clock says so, however late the browser wakes the page (a throttled timer, a locked
// screen). Times are in milliseconds, from Date.now() or performance.now().

type StepKind = "breathe" | "hold";

export interface Step {
	kind: StepKind;
	/** Infinity for a hold that lasts until it is ended (the max hold test) */
	duration: number;
	round: number;
}

export interface HoldResult {
	round: number;
	planned: number;
	/** how long it was held; null until the hold has finished */
	held: number | null;
	/** when each contraction came, from the start of the hold */
	contractions: number[];
	/** ended before its time */
	early: boolean;
}

export interface SessionState {
	steps: Step[];
	/** the step under way; steps.length once the session is over */
	index: number;
	/** when the step under way began, moved on by the time spent paused */
	stepStartedAt: number;
	pausedAt: number | null;
	holds: HoldResult[];
	startedAt: number;
	/** stopped before the end */
	stopped: boolean;
}

/** A table's steps: each round breathes, then holds. */
export function buildSteps(rounds: Round[]): Step[] {
	return rounds.flatMap((round, i): Step[] => [
		{ kind: "breathe", duration: round.rest * 1000, round: i },
		{ kind: "hold", duration: round.hold * 1000, round: i },
	]);
}

export function startSession(steps: Step[], now: number): SessionState {
	const holds = steps
		.filter((step) => step.kind === "hold")
		.map((step) => ({
			round: step.round,
			planned: step.duration,
			held: null,
			contractions: [],
			early: false,
		}));
	return { steps, index: 0, stepStartedAt: now, pausedAt: null, holds, startedAt: now, stopped: false };
}

export function isFinished(state: SessionState): boolean {
	return state.index >= state.steps.length;
}

export function currentStep(state: SessionState): Step | null {
	return state.steps[state.index] ?? null;
}

/** How far into the step under way, not counting a pause. */
export function elapsedInStep(state: SessionState, now: number): number {
	return Math.max(0, (state.pausedAt ?? now) - state.stepStartedAt);
}

export function remainingInStep(state: SessionState, now: number): number {
	const step = currentStep(state);
	if (!step) return 0;
	return Math.max(0, step.duration - elapsedInStep(state, now));
}

function recordHold(holds: HoldResult[], round: number, held: number, early: boolean): HoldResult[] {
	return holds.map((hold) => (hold.round === round ? { ...hold, held, early } : hold));
}

/** Moves past every step whose time is up. Returns the same object when nothing changed. */
export function advance(state: SessionState, now: number): SessionState {
	if (state.pausedAt !== null) return state;
	let next = state;
	for (;;) {
		const step = currentStep(next);
		if (!step || now - next.stepStartedAt < step.duration) return next;
		next = {
			...next,
			holds: step.kind === "hold" ? recordHold(next.holds, step.round, step.duration, false) : next.holds,
			index: next.index + 1,
			stepStartedAt: next.stepStartedAt + step.duration,
		};
	}
}

/**
 * Ends the step under way now: a hold breaks off (and keeps how long it lasted), a rest is cut short and
 * the hold starts.
 */
export function endStep(state: SessionState, now: number): SessionState {
	const current = advance(state, now);
	const step = currentStep(current);
	if (!step) return current;
	const at = current.pausedAt ?? now;
	const held = at - current.stepStartedAt;
	return {
		...current,
		holds:
			step.kind === "hold"
				? recordHold(current.holds, step.round, held, held < step.duration)
				: current.holds,
		index: current.index + 1,
		stepStartedAt: at,
	};
}

/** Notes a contraction (a spasm of the diaphragm) in the hold under way; ignored outside a hold. */
export function markContraction(state: SessionState, now: number): SessionState {
	const current = advance(state, now);
	const step = currentStep(current);
	if (step?.kind !== "hold" || current.pausedAt !== null) return current;
	const at = now - current.stepStartedAt;
	return {
		...current,
		holds: current.holds.map((hold) =>
			hold.round === step.round ? { ...hold, contractions: [...hold.contractions, at] } : hold,
		),
	};
}

export function pause(state: SessionState, now: number): SessionState {
	const current = advance(state, now);
	if (current.pausedAt !== null || isFinished(current)) return current;
	return { ...current, pausedAt: now };
}

export function resume(state: SessionState, now: number): SessionState {
	if (state.pausedAt === null) return state;
	return { ...state, stepStartedAt: state.stepStartedAt + (now - state.pausedAt), pausedAt: null };
}

/** Stops the session; a hold under way keeps how long it had lasted. */
export function stop(state: SessionState, now: number): SessionState {
	const current = advance(state, now);
	const step = currentStep(current);
	if (!step) return current;
	const at = current.pausedAt ?? now;
	const holds =
		step.kind === "hold"
			? recordHold(current.holds, step.round, at - current.stepStartedAt, true)
			: current.holds;
	return { ...current, holds, index: current.steps.length, pausedAt: null, stopped: true };
}

/** The holds that were started, finished or not. */
export function heldRounds(state: SessionState): HoldResult[] {
	return state.holds.filter((hold) => hold.held !== null);
}

/**
 * What to say as a step runs down, by the whole seconds left: the minute and half minute marks of a long
 * step, ten seconds, then three, two, one. Null for any other second.
 */
export function countdownCue(step: Step, secondsLeft: number): string | null {
	if (!Number.isFinite(step.duration) || secondsLeft <= 0) return null;
	const length = step.duration / 1000;
	if (secondsLeft <= 3) return String(secondsLeft);
	const next = step.kind === "breathe" ? "Hold" : "Breathe";
	if (secondsLeft === 10 && length > 15)
		return step.kind === "breathe" ? "Ten seconds. Get ready" : "Ten seconds";
	if (secondsLeft === 30 && length > 45) return `${next} in thirty seconds`;
	if (secondsLeft % 60 === 0 && length > secondsLeft + 15) {
		const minutes = secondsLeft / 60;
		return `${next} in ${minutes === 1 ? "one minute" : `${minutes} minutes`}`;
	}
	return null;
}

/** What to say as a step begins. */
export function stepCue(step: Step, totalRounds: number): string {
	if (step.kind === "hold") return "Hold";
	return step.round === 0 ? "Breathe. Round one" : `Breathe. Round ${step.round + 1} of ${totalRounds}`;
}

/** When the first contraction came in each hold that had one, as a share of the time held. */
export function firstContractionShares(holds: HoldResult[]): number[] {
	return holds.flatMap((hold) => {
		const first = hold.contractions[0];
		return first !== undefined && hold.held ? [first / hold.held] : [];
	});
}
