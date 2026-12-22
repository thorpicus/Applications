import { describe, expect, test } from "bun:test";
import {
	bestMax,
	contractionOnset,
	type HistoryEntry,
	holdRecord,
	latest,
	streak,
	type TableEntry,
	tablesOnDay,
	trend,
} from "../../../../apps/web/src/lib/history";
import {
	formatCountdown,
	formatDuration,
	formatStopwatch,
	parseDuration,
} from "../../../../apps/web/src/lib/time";

const at = (day: number, hour = 9) => new Date(2026, 11, day, hour).toISOString();

const table = (day: number, holds: TableEntry["holds"]): TableEntry => ({
	type: "table",
	id: `t${day}`,
	at: at(day),
	userId: "u1",
	name: "CO₂ table",
	kind: "co2",
	rounds: holds.map((hold) => ({ rest: 60, hold: hold.planned })),
	holds,
	completed: true,
	pb: 120,
});

const entries: HistoryEntry[] = [
	{ type: "max", id: "m1", at: at(1), userId: "u1", seconds: 150, contractions: [80], breatheUp: 120 },
	{ type: "max", id: "m2", at: at(8), userId: "u1", seconds: 170, contractions: [], breatheUp: 120 },
	{ type: "max", id: "m3", at: at(15), userId: "u1", seconds: 160, contractions: [], breatheUp: 120 },
	{ type: "bolt", id: "b1", at: at(19), userId: "u1", seconds: 18 },
	{ type: "bolt", id: "b2", at: at(20), userId: "u1", seconds: 22 },
	table(21, [
		{ planned: 60, held: 60, contractions: [30, 45], early: false },
		{ planned: 60, held: 40, contractions: [], early: true },
		{ planned: 60, held: 60, contractions: [45], early: false },
	]),
];

describe("history", () => {
	test("the best max hold, and the latest of a kind", () => {
		expect(bestMax(entries)?.seconds).toBe(170);
		expect(latest(entries, "bolt")?.seconds).toBe(22);
		expect(latest(entries, "table")?.id).toBe("t21");
	});

	test("tables done on a day", () => {
		expect(tablesOnDay(entries, "2026-12-21")).toHaveLength(1);
		expect(tablesOnDay(entries, "2026-12-20")).toHaveLength(0);
	});

	test("days in a row count back from today, or from yesterday before today's session", () => {
		expect(streak(entries, new Date(2026, 11, 21, 20))).toBe(3);
		expect(streak(entries, new Date(2026, 11, 22, 8))).toBe(3);
		expect(streak(entries, new Date(2026, 11, 23, 8))).toBe(0);
	});

	test("contraction onset averages the first contraction's share over holds that had one", () => {
		const entry = entries[5] as TableEntry;
		expect(contractionOnset(entry)).toBeCloseTo((0.5 + 0.75) / 2);
		expect(
			contractionOnset(table(1, [{ planned: 60, held: 60, contractions: [], early: false }])),
		).toBeNull();
	});

	test("a trend is oldest first, leaving out entries with no value", () => {
		const points = trend([...entries].reverse(), (e) => (e.type === "max" ? e.seconds : null));
		expect(points.map((p) => p.value)).toEqual([150, 170, 160]);
	});

	test("a hold's milliseconds become seconds, contractions to the tenth", () => {
		expect(holdRecord({ planned: 60000, held: 45449, contractions: [12345], early: true })).toEqual({
			planned: 60,
			held: 45,
			contractions: [12.3],
			early: true,
		});
	});
});

describe("time", () => {
	test("durations read as m:ss", () => {
		expect(formatDuration(0)).toBe("0:00");
		expect(formatDuration(95)).toBe("1:35");
		expect(formatDuration(3725)).toBe("1:02:05");
		expect(formatCountdown(1)).toBe("0:01");
		expect(formatCountdown(59_001)).toBe("1:00");
		expect(formatStopwatch(65_340)).toBe("1:05.3");
	});

	test("durations typed in several ways", () => {
		expect(parseDuration("1:30")).toBe(90);
		expect(parseDuration("90")).toBe(90);
		expect(parseDuration("2m")).toBe(120);
		expect(parseDuration("1m 30s")).toBe(90);
		expect(parseDuration("45s")).toBe(45);
		expect(parseDuration("1:75")).toBeNull();
		expect(parseDuration("abc")).toBeNull();
		expect(parseDuration("")).toBeNull();
	});
});
