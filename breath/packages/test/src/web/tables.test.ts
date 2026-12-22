import { describe, expect, test } from "bun:test";
import {
	co2Table,
	DEFAULT_CO2,
	DEFAULT_O2,
	o2Table,
	starterRounds,
	tableDuration,
	unsafeRounds,
} from "../../../../apps/web/src/lib/tables";

describe("CO₂ table", () => {
	test("holds half the personal best every round while the rest shrinks by 15 seconds", () => {
		const rounds = co2Table(180);
		expect(rounds).toHaveLength(8);
		expect(rounds.every((round) => round.hold === 90)).toBe(true);
		expect(rounds.map((round) => round.rest)).toEqual([120, 105, 90, 75, 60, 45, 30, 15]);
	});

	test("the rest never goes below the shortest allowed", () => {
		const rounds = co2Table(120, { ...DEFAULT_CO2, rounds: 12, minRest: 30 });
		expect(Math.min(...rounds.map((round) => round.rest))).toBe(30);
	});

	test("holds are rounded to 5 seconds, and never more than 80% of the best", () => {
		expect(co2Table(97)[0]?.hold).toBe(50);
		expect(co2Table(100, { ...DEFAULT_CO2, holdShare: 0.95 })[0]?.hold).toBe(80);
	});
});

describe("O₂ table", () => {
	test("rests stay at two minutes while holds grow from 40% to 80% of the best", () => {
		const rounds = o2Table(200);
		expect(rounds.every((round) => round.rest === 120)).toBe(true);
		expect(rounds[0]?.hold).toBe(80);
		expect(rounds.at(-1)?.hold).toBe(160);
		const holds = rounds.map((round) => round.hold);
		expect([...holds].sort((a, b) => a - b)).toEqual(holds);
	});

	test("an end share past 80% is held at 80%", () => {
		const rounds = o2Table(100, { ...DEFAULT_O2, endShare: 1 });
		expect(rounds.at(-1)?.hold).toBe(80);
	});

	test("a one-round table holds the first share", () => {
		expect(o2Table(100, { ...DEFAULT_O2, rounds: 1 })).toEqual([{ rest: 120, hold: 40 }]);
	});
});

describe("table helpers", () => {
	test("the duration adds every rest and hold", () => {
		expect(
			tableDuration([
				{ rest: 60, hold: 30 },
				{ rest: 45, hold: 30 },
			]),
		).toBe(165);
	});

	test("holds over 80% of the best are flagged; none without a best", () => {
		const rounds = [
			{ rest: 60, hold: 70 },
			{ rest: 60, hold: 90 },
		];
		expect(unsafeRounds(rounds, 100)).toEqual([1]);
		expect(unsafeRounds(rounds, null)).toEqual([]);
	});

	test("a new custom table starts as a short CO₂ table", () => {
		expect(starterRounds(null)).toHaveLength(4);
		expect(starterRounds(120)[0]).toEqual({ rest: 120, hold: 60 });
	});
});
