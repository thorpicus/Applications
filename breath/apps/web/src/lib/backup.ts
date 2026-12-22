// Backups: everything on this device as one JSON file, to move it to another device or keep it safe. Pure, so
// tested.
//
// Version 2 holds every user, with their history and training. Version 1 (from before there were users) holds
// one person's: restoring it gives it to the user chosen at the time.

import { type HistoryEntry, isEntry } from "./history";
import { DEFAULT_TRAINING, type TrainingData, type User } from "./users";

const APP = "breath-tables";

interface BackupV2 {
	app: typeof APP;
	version: 2;
	exportedAt: string;
	users: User[];
	history: HistoryEntry[];
	training: Record<string, TrainingData>;
}

export type Restore =
	/** everyone's data, replacing all of it */
	| { kind: "everyone"; users: User[]; history: HistoryEntry[]; training: Record<string, TrainingData> }
	/** one person's (a version 1 backup), given to the user chosen now */
	| { kind: "one"; history: HistoryEntry[]; training: TrainingData | null };

export function makeBackup(
	users: User[],
	history: HistoryEntry[],
	training: Record<string, TrainingData>,
	now: Date = new Date(),
): BackupV2 {
	return { app: APP, version: 2, exportedAt: now.toISOString(), users, history, training };
}

const isUser = (value: unknown): value is User => {
	const user = value as User;
	return (
		typeof user === "object" &&
		user !== null &&
		typeof user.id === "string" &&
		typeof user.name === "string" &&
		user.name.trim() !== "" &&
		(user.colour === null || typeof user.colour === "string")
	);
};

const isTraining = (value: unknown): value is TrainingData => {
	const training = value as TrainingData;
	return (
		typeof training === "object" &&
		training !== null &&
		(training.pb === null || typeof training.pb === "number") &&
		typeof training.co2 === "object" &&
		typeof training.o2 === "object" &&
		Array.isArray(training.custom)
	);
};

/** Reads a backup, checking it before anything is replaced. Null when it isn't one, or is damaged. */
export function readBackup(json: unknown): Restore | null {
	const backup = json as Partial<BackupV2> & { version?: number };
	if (typeof backup !== "object" || backup === null || !Array.isArray(backup.history)) return null;
	if (!backup.history.every(isEntry)) return null;

	if (backup.version === 2) {
		const { users, history, training } = backup;
		if (!Array.isArray(users) || users.length === 0 || !users.every(isUser)) return null;
		const ids = new Set(users.map((u) => u.id));
		if (ids.size !== users.length || !history.every((entry) => ids.has(entry.userId))) return null;
		const sets = Object.entries(training ?? {}).filter(([id, data]) => ids.has(id) && isTraining(data));
		return { kind: "everyone", users, history, training: Object.fromEntries(sets) };
	}

	// Version 1: one person's history and training
	const training = (json as { training?: unknown }).training;
	return {
		kind: "one",
		history: backup.history,
		training: isTraining(training) ? { ...DEFAULT_TRAINING, ...training } : null,
	};
}
