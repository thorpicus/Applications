import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { HistoryEntry } from "@/lib/history";

interface HistoryState {
	/** everyone's entries, each with its user */
	entries: HistoryEntry[];
	add: (entry: HistoryEntry) => void;
	remove: (id: string) => void;
	/** replaces one user's entries (none: clears their history) */
	replaceUser: (userId: string, entries: HistoryEntry[]) => void;
	replaceAll: (entries: HistoryEntry[]) => void;
}

// Every session, test and score, for every user, kept on this device only.
export const useHistoryStore = create<HistoryState>()(
	persist(
		(set) => ({
			entries: [],
			add: (entry) => set((state) => ({ entries: [...state.entries, entry] })),
			remove: (id) => set((state) => ({ entries: state.entries.filter((entry) => entry.id !== id) })),
			replaceUser: (userId, entries) =>
				set((state) => ({
					entries: [
						...state.entries.filter((entry) => entry.userId !== userId),
						...entries.map((entry) => ({ ...entry, userId })),
					],
				})),
			replaceAll: (entries) => set({ entries }),
		}),
		{ name: "breath.history" },
	),
);
