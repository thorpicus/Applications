import type { Round, TableKind } from "./tables";
import { localDay } from "./time";

// What has been done, as kept on this device. Times are in seconds (to the tenth for contractions).

interface HoldRecord {
	planned: number;
	held: number;
	/** seconds into the hold */
	contractions: number[];
	early: boolean;
}

/** What every entry has: its id, when it was done, and whose it is. */
interface Entry {
	id: string;
	at: string;
	userId: string;
}

export interface TableEntry extends Entry {
	type: "table";
	name: string;
	kind: TableKind;
	rounds: Round[];
	holds: HoldRecord[];
	/** every round done to the end */
	completed: boolean;
	/** the personal best the table was built from */
	pb: number | null;
}

export interface MaxEntry extends Entry {
	type: "max";
	seconds: number;
	contractions: number[];
	breatheUp: number;
}

export interface BoltEntry extends Entry {
	type: "bolt";
	seconds: number;
}

export type HistoryEntry = TableEntry | MaxEntry | BoltEntry;

const tenths = (ms: number) => Math.round(ms / 100) / 10;
const seconds = (ms: number) => Math.round(ms / 1000);

/** A finished hold, from the timer's milliseconds. */
export function holdRecord(hold: { planned: number; held: number; contractions: number[]; early: boolean }) {
	return {
		planned: seconds(hold.planned),
		held: seconds(hold.held),
		contractions: hold.contractions.map(tenths),
		early: hold.early,
	} satisfies HoldRecord;
}

export function newId(): string {
	return crypto.randomUUID();
}

/** Newest first. */
export function sortEntries(entries: HistoryEntry[]): HistoryEntry[] {
	return [...entries].sort((a, b) => b.at.localeCompare(a.at));
}

export function bestMax(entries: HistoryEntry[]): MaxEntry | null {
	let best: MaxEntry | null = null;
	for (const entry of entries)
		if (entry.type === "max" && (!best || entry.seconds > best.seconds)) best = entry;
	return best;
}

export function latest<T extends HistoryEntry["type"]>(
	entries: HistoryEntry[],
	type: T,
): Extract<HistoryEntry, { type: T }> | null {
	let found: HistoryEntry | null = null;
	for (const entry of entries) if (entry.type === type && (!found || entry.at > found.at)) found = entry;
	return found as Extract<HistoryEntry, { type: T }> | null;
}

/** The tables done on a day (today by default), by kind. */
export function tablesOnDay(entries: HistoryEntry[], day: string = localDay()): TableEntry[] {
	return entries.filter(
		(entry): entry is TableEntry => entry.type === "table" && localDay(new Date(entry.at)) === day,
	);
}

/** Days in a row, up to today (or yesterday, before today's session), with any training. */
export function streak(entries: HistoryEntry[], today: Date = new Date()): number {
	const days = new Set(entries.map((entry) => localDay(new Date(entry.at))));
	const day = new Date(today);
	if (!days.has(localDay(day))) day.setDate(day.getDate() - 1);
	let count = 0;
	while (days.has(localDay(day))) {
		count++;
		day.setDate(day.getDate() - 1);
	}
	return count;
}

/**
 * When contractions began in a table, on average: the first one's time as a share of the hold, over the
 * holds that had any. Later is better: it's the plainest sign of CO₂ tolerance growing. Null with none.
 */
export function contractionOnset(entry: TableEntry): number | null {
	const shares = entry.holds.flatMap((hold) => {
		const first = hold.contractions[0];
		return first !== undefined && hold.held > 0 ? [first / hold.held] : [];
	});
	if (shares.length === 0) return null;
	return shares.reduce((sum, share) => sum + share, 0) / shares.length;
}

/** Holds with no contraction at all, of those held. */
export function calmHolds(entry: TableEntry): number {
	return entry.holds.filter((hold) => hold.contractions.length === 0).length;
}

export interface TrendPoint {
	at: string;
	value: number;
}

/** A measure over time, oldest first, for the progress charts. */
export function trend(entries: HistoryEntry[], pick: (entry: HistoryEntry) => number | null): TrendPoint[] {
	return entries
		.flatMap((entry) => {
			const value = pick(entry);
			return value === null ? [] : [{ at: entry.at, value }];
		})
		.sort((a, b) => a.at.localeCompare(b.at));
}

/** One user's entries. */
export function entriesFor(entries: HistoryEntry[], userId: string | undefined): HistoryEntry[] {
	return entries.filter((entry) => entry.userId === userId);
}

/** An entry as stored: one of the known kinds, with an id and a date. Its user is checked by the caller. */
export function isEntry(value: unknown): value is HistoryEntry {
	const entry = value as HistoryEntry;
	return (
		typeof entry === "object" &&
		entry !== null &&
		["table", "max", "bolt"].includes(entry.type) &&
		typeof entry.id === "string" &&
		typeof entry.at === "string" &&
		!Number.isNaN(Date.parse(entry.at))
	);
}
