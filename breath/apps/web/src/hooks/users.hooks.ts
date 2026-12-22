import { useMemo } from "react";
import { entriesFor } from "@/lib/history";
import type { Co2Options, O2Options } from "@/lib/tables";
import { type CustomTable, resolveUser, type User } from "@/lib/users";
import { useHistoryStore } from "@/stores/history.store";
import { usePreferencesStore } from "@/stores/preferences.store";
import { trainingFor, useTrainingStore } from "@/stores/training.store";
import { useUsersStore } from "@/stores/users.store";

// The pages see the chosen user's data only: their history, personal best and tables.

export function useUsers(): User[] {
	return useUsersStore((state) => state.users);
}

/** Who is training: the chosen user, or the first if the choice is gone. There's always one (ensureUsers). */
export function useCurrentUser(): User {
	const users = useUsers();
	const userId = usePreferencesStore((state) => state.userId);
	const user = resolveUser(users, userId);
	if (!user) throw new Error("No users: ensureUsers() runs before the app shows");
	return user;
}

/** The chosen user's training set-up, and changes to it. */
export function useTraining() {
	const { id: userId } = useCurrentUser();
	const byUser = useTrainingStore((state) => state.byUser);
	const store = useTrainingStore.getState();
	return {
		userId,
		...trainingFor(byUser, userId),
		setPb: (pb: number | null) => store.setPb(userId, pb),
		setCo2: (changes: Partial<Co2Options>) => store.setCo2(userId, changes),
		setO2: (changes: Partial<O2Options>) => store.setO2(userId, changes),
		resetTables: () => store.resetTables(userId),
		saveCustom: (table: Omit<CustomTable, "id"> & { id?: string }) => store.saveCustom(userId, table),
		removeCustom: (id: string) => store.removeCustom(userId, id),
	};
}

/** The chosen user's history. New entries name their user: the one training when the session started. */
export function useHistory() {
	const { id: userId } = useCurrentUser();
	const all = useHistoryStore((state) => state.entries);
	const add = useHistoryStore((state) => state.add);
	const remove = useHistoryStore((state) => state.remove);
	const entries = useMemo(() => entriesFor(all, userId), [all, userId]);
	return { userId, entries, add, remove };
}
