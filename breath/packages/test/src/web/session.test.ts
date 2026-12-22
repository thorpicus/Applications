import { describe, expect, test } from "bun:test";
import {
	advance,
	buildSteps,
	countdownCue,
	currentStep,
	endStep,
	firstContractionShares,
	heldRounds,
	isFinished,
	markContraction,
	pause,
	remainingInStep,
	resume,
	startSession,
	stepCue,
	stop,
} from "../../../../apps/web/src/lib/session";

const rounds = [
	{ rest: 10, hold: 20 },
	{ rest: 5, hold: 20 },
];
const T0 = 1_000_000;
const s = (seconds: number) => T0 + seconds * 1000;

describe("session timer", () => {
	test("each round breathes then holds", () => {
		expect(buildSteps(rounds).map((step) => `${step.kind}:${step.duration}`)).toEqual([
			"breathe:10000",
			"hold:20000",
			"breathe:5000",
			"hold:20000",
		]);
	});

	test("moves on by the clock, however late it's asked, and records full holds", () => {
		let state = startSession(buildSteps(rounds), T0);
		state = advance(state, s(9.9));
		expect(state.index).toBe(0);
		expect(remainingInStep(state, s(9.9))).toBeCloseTo(100);
		// One tick 36 seconds in: past the first rest, the first hold and the second rest
		state = advance(state, s(36));
		expect(state.index).toBe(3);
		expect(state.holds[0]?.held).toBe(20000);
		expect(remainingInStep(state, s(36))).toBe(19000);
		state = advance(state, s(60));
		expect(isFinished(state)).toBe(true);
		expect(state.stopped).toBe(false);
	});

	test("a pause stops the clock, and resuming carries on where it left off", () => {
		let state = startSession(buildSteps(rounds), T0);
		state = pause(state, s(4));
		expect(advance(state, s(100))).toBe(state);
		expect(remainingInStep(state, s(100))).toBe(6000);
		state = resume(state, s(100));
		expect(remainingInStep(state, s(101))).toBe(5000);
	});

	test("contractions are timed from the start of the hold; none are kept outside a hold", () => {
		let state = startSession(buildSteps(rounds), T0);
		state = markContraction(state, s(5));
		expect(state.holds[0]?.contractions).toEqual([]);
		state = markContraction(state, s(18));
		state = markContraction(state, s(25));
		expect(state.holds[0]?.contractions).toEqual([8000, 15000]);
	});

	test("ending a hold early keeps how long it lasted; ending a rest starts the hold", () => {
		let state = startSession(buildSteps(rounds), T0);
		state = endStep(state, s(3));
		expect(currentStep(state)?.kind).toBe("hold");
		expect(remainingInStep(state, s(3))).toBe(20000);
		state = endStep(state, s(15));
		expect(state.holds[0]).toMatchObject({ held: 12000, early: true });
		expect(currentStep(state)?.round).toBe(1);
	});

	test("an open-ended hold runs until it's ended (the max hold test)", () => {
		const steps = [
			{ kind: "breathe" as const, duration: 60_000, round: 0 },
			{ kind: "hold" as const, duration: Number.POSITIVE_INFINITY, round: 0 },
		];
		let state = advance(startSession(steps, T0), s(3600));
		expect(currentStep(state)?.kind).toBe("hold");
		state = endStep(state, s(3700));
		expect(isFinished(state)).toBe(true);
		expect(state.holds[0]?.held).toBe(3_640_000);
	});

	test("stopping keeps the hold under way, and marks the session stopped", () => {
		let state = startSession(buildSteps(rounds), T0);
		state = stop(state, s(14));
		expect(isFinished(state)).toBe(true);
		expect(state.stopped).toBe(true);
		expect(heldRounds(state)).toHaveLength(1);
		expect(state.holds[0]).toMatchObject({ held: 4000, early: true });
	});

	test("first contractions as a share of each hold", () => {
		const holds = [
			{ round: 0, planned: 20000, held: 20000, contractions: [10000, 15000], early: false },
			{ round: 1, planned: 20000, held: 20000, contractions: [], early: false },
		];
		expect(firstContractionShares(holds)).toEqual([0.5]);
	});
});

describe("cues", () => {
	const rest = { kind: "breathe" as const, duration: 120_000, round: 1 };
	const hold = { kind: "hold" as const, duration: 90_000, round: 1 };

	test("count down the last seconds, and call ten and thirty seconds out", () => {
		expect(countdownCue(rest, 3)).toBe("3");
		expect(countdownCue(rest, 10)).toBe("Ten seconds. Get ready");
		expect(countdownCue(rest, 30)).toBe("Hold in thirty seconds");
		expect(countdownCue(hold, 60)).toBe("Breathe in one minute");
		expect(countdownCue(rest, 11)).toBeNull();
		expect(countdownCue(rest, 0)).toBeNull();
	});

	test("say nothing at the start of a step, nor for an open-ended hold", () => {
		expect(countdownCue(rest, 120)).toBeNull();
		expect(countdownCue({ ...hold, duration: Number.POSITIVE_INFINITY }, 3)).toBeNull();
	});

	test("name the step and round as it begins", () => {
		expect(stepCue(hold, 8)).toBe("Hold");
		expect(stepCue({ ...rest, round: 0 }, 8)).toBe("Breathe. Round one");
		expect(stepCue(rest, 8)).toBe("Breathe. Round 2 of 8");
	});
});
