import { create } from "zustand";
import { persist } from "zustand/middleware";
import { newId } from "@/lib/history";
import type { Co2Options, O2Options } from "@/lib/tables";
import { type CustomTable, DEFAULT_TRAINING, migrateTraining, type TrainingData } from "@/lib/users";

interface TrainingState {
	/** each user's set-up, by user id; a user with none has the defaults */
	byUser: Record<string, TrainingData>;
	setPb: (userId: string, pb: number | null) => void;
	setCo2: (userId: string, changes: Partial<Co2Options>) => void;
	setO2: (userId: string, changes: Partial<O2Options>) => void;
	resetTables: (userId: string) => void;
	/** adds a table, or replaces the one with the same id; returns its id */
	saveCustom: (userId: string, table: Omit<CustomTable, "id"> & { id?: string }) => string;
	removeCustom: (userId: string, id: string) => void;
	/** a user's whole set-up, or none (back to the defaults) */
	replaceUser: (userId: string, data: TrainingData | null) => void;
	replaceAll: (byUser: Record<string, TrainingData>) => void;
}

/** A user's set-up, or the defaults when they have none yet. */
export const trainingFor = (byUser: Record<string, TrainingData>, userId: string | undefined): TrainingData =>
	(userId && byUser[userId]) || DEFAULT_TRAINING;

export const useTrainingStore = create<TrainingState>()(
	persist(
		(set, get) => {
			/** changes one user's set-up, starting from the defaults if they have none */
			const change = (userId: string, update: (data: TrainingData) => Partial<TrainingData>) =>
				set((state) => {
					const data = trainingFor(state.byUser, userId);
					return { byUser: { ...state.byUser, [userId]: { ...data, ...update(data) } } };
				});
			return {
				byUser: {},
				setPb: (userId, pb) => change(userId, () => ({ pb })),
				setCo2: (userId, changes) => change(userId, (data) => ({ co2: { ...data.co2, ...changes } })),
				setO2: (userId, changes) => change(userId, (data) => ({ o2: { ...data.o2, ...changes } })),
				resetTables: (userId) =>
					change(userId, () => ({ co2: DEFAULT_TRAINING.co2, o2: DEFAULT_TRAINING.o2 })),
				saveCustom: (userId, table) => {
					const id = table.id ?? newId();
					const saved = { ...table, id };
					const exists = trainingFor(get().byUser, userId).custom.some((t) => t.id === id);
					change(userId, (data) => ({
						custom: exists ? data.custom.map((t) => (t.id === id ? saved : t)) : [...data.custom, saved],
					}));
					return id;
				},
				removeCustom: (userId, id) =>
					change(userId, (data) => ({ custom: data.custom.filter((t) => t.id !== id) })),
				replaceUser: (userId, data) =>
					set((state) => {
						const { [userId]: _, ...rest } = state.byUser;
						return { byUser: data ? { ...rest, [userId]: data } : rest };
					}),
				replaceAll: (byUser) => set({ byUser }),
			};
		},
		// Version 1 keeps a set-up per user; version 0's one set-up is handed to the first user (users.actions.ts)
		{
			name: "breath.training",
			version: 1,
			migrate: (persisted, version) => migrateTraining(persisted, version) as TrainingState,
		},
	),
);
