import { describe, expect, test } from "bun:test";
import { boltBand } from "../../../../apps/web/src/lib/bolt";
import { breathAt, cycleLength, patternById, patternSummary } from "../../../../apps/web/src/lib/breathing";

const box = patternById("box");
const relaxed = patternById("relaxed");

describe("paced breathing", () => {
	test("the patterns exist", () => {
		expect(box).toBeDefined();
		expect(relaxed).toBeDefined();
	});

	test("box breathing goes in, hold, out, hold, four seconds each", () => {
		if (!box) throw new Error("no box pattern");
		expect(cycleLength(box)).toBe(16);
		expect(breathAt(box, 1000).phase).toBe("inhale");
		expect(breathAt(box, 5000).phase).toBe("holdIn");
		expect(breathAt(box, 9000).phase).toBe("exhale");
		expect(breathAt(box, 13000).phase).toBe("holdOut");
		expect(breathAt(box, 17000)).toMatchObject({ phase: "inhale", cycle: 1 });
	});

	test("the lungs fill on the way in and empty on the way out", () => {
		if (!box) throw new Error("no box pattern");
		expect(breathAt(box, 0).fullness).toBeCloseTo(0);
		expect(breathAt(box, 2000).fullness).toBeCloseTo(0.5);
		expect(breathAt(box, 6000).fullness).toBe(1);
		expect(breathAt(box, 14000).fullness).toBe(0);
	});

	test("phases of no length are skipped", () => {
		if (!relaxed) throw new Error("no relaxed pattern");
		expect(breathAt(relaxed, 4500).phase).toBe("exhale");
		expect(breathAt(relaxed, 4500).remaining).toBe(7500);
		expect(patternSummary(relaxed)).toBe("4 in · 8 out");
	});
});

describe("BOLT bands", () => {
	test("each score falls in its band", () => {
		expect(boltBand(5).label).toBe("Very low");
		expect(boltBand(10).label).toBe("Low");
		expect(boltBand(25).label).toBe("Moderate");
		expect(boltBand(39).label).toBe("Good");
		expect(boltBand(55).label).toBe("Excellent");
	});
});
