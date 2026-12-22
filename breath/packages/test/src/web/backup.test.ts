import { describe, expect, test } from "bun:test";
import { makeBackup, readBackup } from "../../../../apps/web/src/lib/backup";
import type { HistoryEntry } from "../../../../apps/web/src/lib/history";
import { DEFAULT_TRAINING, type User } from "../../../../apps/web/src/lib/users";

const users: User[] = [
	{ id: "a", name: "Alex", colour: "#257de0", createdAt: "2026-12-01T09:00:00.000Z" },
	{ id: "s", name: "Sam", colour: null, createdAt: "2026-12-02T09:00:00.000Z" },
];
const history: HistoryEntry[] = [
	{ type: "bolt", id: "b1", at: "2026-12-03T08:00:00.000Z", userId: "a", seconds: 21 },
	{
		type: "max",
		id: "m1",
		at: "2026-12-04T08:00:00.000Z",
		userId: "s",
		seconds: 140,
		contractions: [],
		breatheUp: 120,
	},
];
const training = { a: { ...DEFAULT_TRAINING, pb: 150 }, s: { ...DEFAULT_TRAINING, pb: 140 } };
const roundTrip = (value: unknown) => JSON.parse(JSON.stringify(value)) as unknown;

describe("backups", () => {
	test("a backup holds every user, with their history and training, and reads back the same", () => {
		const backup = makeBackup(users, history, training, new Date("2026-12-21T10:00:00Z"));
		expect(backup.version).toBe(2);
		expect(readBackup(roundTrip(backup))).toEqual({ kind: "everyone", users, history, training });
	});

	test("one from before there were users is one person's, for the user chosen now", () => {
		const v1 = {
			app: "breath-tables",
			version: 1,
			history: [{ type: "bolt", id: "b1", at: "2026-12-03T08:00:00.000Z", seconds: 21 }],
			training: { pb: 120, co2: DEFAULT_TRAINING.co2, o2: DEFAULT_TRAINING.o2, custom: [] },
		};
		const restore = readBackup(v1);
		expect(restore?.kind).toBe("one");
		if (restore?.kind !== "one") return;
		expect(restore.history).toHaveLength(1);
		expect(restore.training?.pb).toBe(120);
	});

	test("damaged backups are refused before anything is replaced", () => {
		const good = roundTrip(makeBackup(users, history, training)) as Record<string, unknown>;
		expect(readBackup(null)).toBeNull();
		expect(readBackup({})).toBeNull();
		expect(readBackup({ ...good, users: [] })).toBeNull();
		// An entry whose user isn't in the backup
		expect(readBackup({ ...good, users: [users[0]] })).toBeNull();
		// Two users with one id
		expect(readBackup({ ...good, users: [users[0], { ...users[1], id: "a" }] })).toBeNull();
		expect(readBackup({ ...good, history: [{ type: "other", id: "x", at: "2026-12-01" }] })).toBeNull();
		expect(readBackup({ ...good, history: [{ type: "bolt", id: "x", at: "not a date" }] })).toBeNull();
	});

	test("training for a user the backup doesn't have is left out", () => {
		const backup = roundTrip(makeBackup(users, history, { ...training, gone: DEFAULT_TRAINING }));
		const restore = readBackup(backup);
		expect(restore?.kind === "everyone" && Object.keys(restore.training)).toEqual(["a", "s"]);
	});
});
