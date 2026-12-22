import { describe, expect, test } from "bun:test";
import type { HistoryEntry } from "../../../../apps/web/src/lib/history";
import { DEFAULT_CO2 } from "../../../../apps/web/src/lib/tables";
import {
	adoptEntries,
	LEGACY_KEY,
	migrateTraining,
	nameProblem,
	nextColour,
	resolveUser,
	USER_COLOURS,
	type User,
} from "../../../../apps/web/src/lib/users";

const user = (id: string, name: string, colour: string | null = null): User => ({
	id,
	name,
	colour,
	createdAt: "2026-12-01T09:00:00.000Z",
});
const alex = user("a", "Alex", USER_COLOURS[0]);
const sam = user("s", "Sam", USER_COLOURS[1]);

describe("users", () => {
	test("a name must be given, short enough, and not someone else's", () => {
		expect(nameProblem("  ", [alex])).toBe("Enter a name");
		expect(nameProblem("x".repeat(41), [alex])).toBe("40 characters at most");
		expect(nameProblem(" alex ", [alex, sam])).toBe("Someone already has that name");
		// Their own name is fine when it's them being renamed
		expect(nameProblem("ALEX", [alex, sam], "a")).toBeNull();
		expect(nameProblem("Jo", [alex, sam])).toBeNull();
	});

	test("new users get the next colour no one has", () => {
		expect(nextColour([])).toBe(USER_COLOURS[0] as string);
		expect(nextColour([alex, sam])).toBe(USER_COLOURS[2] as string);
		const everyColour = USER_COLOURS.map((c, i) => user(String(i), `U${i}`, c));
		expect(USER_COLOURS).toContain(nextColour(everyColour));
	});

	test("the chosen user, or the first when they're gone or none was chosen", () => {
		expect(resolveUser([alex, sam], "s")).toBe(sam);
		expect(resolveUser([alex, sam], "removed")).toBe(alex);
		expect(resolveUser([alex, sam], null)).toBe(alex);
		expect(resolveUser([], null)).toBeNull();
	});
});

describe("data from before users", () => {
	test("history with no user is given to the first user; others' entries are left alone", () => {
		const entries = [
			{ type: "bolt", id: "1", at: "2026-12-01T08:00:00.000Z", seconds: 20 },
			{ type: "bolt", id: "2", at: "2026-12-02T08:00:00.000Z", userId: "s", seconds: 22 },
		] as HistoryEntry[];
		expect(adoptEntries(entries, "a").map((e) => e.userId)).toEqual(["a", "s"]);
	});

	test("one person's training set-up is kept aside for the first user", () => {
		const old = {
			pb: 150,
			co2: DEFAULT_CO2,
			o2: { rounds: 6, rest: 90, startShare: 0.4, endShare: 0.7 },
			custom: [],
		};
		expect(migrateTraining(old, 0)).toEqual({ byUser: { [LEGACY_KEY]: old } });
		// Nothing was kept before: nothing to hand on
		expect(migrateTraining(undefined, 0)).toEqual({ byUser: {} });
		// Already per user
		const byUser = { a: { ...old, pb: 160 } };
		expect(migrateTraining({ byUser }, 1)).toEqual({ byUser });
	});
});
