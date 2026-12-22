// The people who train on this device. There's no login: whoever is training picks themselves at the top of
// the sidebar, as in the Accounts app (one at a time here). Each has their own history, personal best, table
// settings and tables. Pure, so tested.

import type { HistoryEntry } from "./history";
import { type Co2Options, DEFAULT_CO2, DEFAULT_O2, type O2Options, type Round } from "./tables";

export interface User {
	id: string;
	name: string;
	/** the sidebar's colour while they're chosen; null for the app's own */
	colour: string | null;
	createdAt: string;
}

export interface CustomTable {
	id: string;
	name: string;
	rounds: Round[];
}

/** One user's training set-up: what their tables are built from, and their own tables. */
export interface TrainingData {
	/** the personal best static hold, in seconds, that the CO₂ and O₂ tables are built from */
	pb: number | null;
	co2: Co2Options;
	o2: O2Options;
	custom: CustomTable[];
}

export const DEFAULT_TRAINING: TrainingData = { pb: null, co2: DEFAULT_CO2, o2: DEFAULT_O2, custom: [] };

/** The first user's name, made for whoever used the app before it had users. */
export const FIRST_USER_NAME = "Me";

/** Where the data from before users is kept until it's handed to the first user. */
export const LEGACY_KEY = "legacy";

/** Colours offered for new users, in turn: the chart palette's first slots, which read well under white text. */
export const USER_COLOURS = ["#257de0", "#6a4ce2", "#008a17", "#e24d8b", "#d28e05", "#00a888"];

/** Why a name can't be used, or null when it can: not blank, not too long, not another user's. */
export function nameProblem(name: string, users: User[], exceptId?: string): string | null {
	const trimmed = name.trim();
	if (!trimmed) return "Enter a name";
	if (trimmed.length > 40) return "40 characters at most";
	const taken = users.some((u) => u.id !== exceptId && u.name.trim().toLowerCase() === trimmed.toLowerCase());
	return taken ? "Someone already has that name" : null;
}

/** The colour for the next user: the first one no one has yet, else round again. */
export function nextColour(users: User[]): string {
	const used = new Set(users.map((u) => u.colour));
	return (
		USER_COLOURS.find((c) => !used.has(c)) ?? USER_COLOURS[users.length % USER_COLOURS.length] ?? "#257de0"
	);
}

/** The chosen user, or the first when the choice is unset or they've been removed. Null with no users. */
export function resolveUser(users: User[], chosenId: string | null): User | null {
	return users.find((u) => u.id === chosenId) ?? users[0] ?? null;
}

/** History saved before users existed has no user: it's given to `userId`. */
export function adoptEntries(entries: HistoryEntry[], userId: string): HistoryEntry[] {
	return entries.map((entry) => (entry.userId ? entry : { ...entry, userId }));
}

/**
 * The training store as it was before users (version 0: one person's set-up), kept under LEGACY_KEY until
 * there is a first user to give it to.
 */
export function migrateTraining(
	persisted: unknown,
	version: number,
): { byUser: Record<string, TrainingData> } {
	const state = (persisted ?? {}) as Partial<TrainingData> & { byUser?: Record<string, TrainingData> };
	if (version >= 1 && state.byUser) return { byUser: state.byUser };
	const kept = ["pb", "co2", "o2", "custom"].some((key) => key in state);
	const { pb = null, co2 = DEFAULT_CO2, o2 = DEFAULT_O2, custom = [] } = state;
	return { byUser: kept ? { [LEGACY_KEY]: { pb, co2, o2, custom } } : {} };
}
