import type { Restore } from "@/lib/backup";
import {
	adoptEntries,
	FIRST_USER_NAME,
	LEGACY_KEY,
	nameProblem,
	nextColour,
	resolveUser,
	type User,
} from "@/lib/users";
import { useHistoryStore } from "./history.store";
import { usePreferencesStore } from "./preferences.store";
import { useTrainingStore } from "./training.store";
import { useUsersStore } from "./users.store";

// What changes several stores at once: there must always be a user, a user goes with their data, and a backup
// replaces it all.

/**
 * Makes sure there's a user, and one is chosen. Run once, before the app shows. On the first run after users
 * were added, what was kept before (history, personal best, tables) becomes the first user's, called "Me".
 */
export function ensureUsers(): void {
	const usersStore = useUsersStore.getState();
	const first = usersStore.users[0] ?? usersStore.add(FIRST_USER_NAME, nextColour([]));

	const { byUser, replaceUser } = useTrainingStore.getState();
	const legacy = byUser[LEGACY_KEY];
	if (legacy) {
		if (!byUser[first.id]) replaceUser(first.id, legacy);
		replaceUser(LEGACY_KEY, null);
	}
	const { entries, replaceAll } = useHistoryStore.getState();
	if (entries.some((entry) => !entry.userId)) replaceAll(adoptEntries(entries, first.id));

	const preferences = usePreferencesStore.getState();
	const chosen = resolveUser(useUsersStore.getState().users, preferences.userId);
	if (chosen && chosen.id !== preferences.userId) preferences.setUser(chosen.id);
}

/** Adds a user; throws with the reason when the name can't be used. */
export function addUser(name: string, colour: string | null): User {
	const { users, add } = useUsersStore.getState();
	const problem = nameProblem(name, users);
	if (problem) throw new Error(problem);
	return add(name, colour);
}

/**
 * Removes a user with everything of theirs: history, personal best, tables. The last user can't be removed.
 * When they were the one chosen, the first remaining user is chosen instead.
 */
export function deleteUser(id: string): void {
	const { users, remove } = useUsersStore.getState();
	if (users.length <= 1) throw new Error("There must always be one user");
	remove(id);
	useHistoryStore.getState().replaceUser(id, []);
	useTrainingStore.getState().replaceUser(id, null);
	const preferences = usePreferencesStore.getState();
	if (preferences.userId === id) {
		const next = useUsersStore.getState().users[0];
		if (next) preferences.setUser(next.id);
	}
}

/** Restores a backup: everyone's (replacing every user), or one person's (for the user chosen now). */
export function restoreBackup(restore: Restore, currentUserId: string): void {
	if (restore.kind === "everyone") {
		useUsersStore.getState().replaceAll(restore.users);
		useHistoryStore.getState().replaceAll(restore.history);
		useTrainingStore.getState().replaceAll(restore.training);
		ensureUsers();
		return;
	}
	useHistoryStore.getState().replaceUser(currentUserId, restore.history);
	if (restore.training) useTrainingStore.getState().replaceUser(currentUserId, restore.training);
}
