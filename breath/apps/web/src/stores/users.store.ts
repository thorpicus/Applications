import { create } from "zustand";
import { persist } from "zustand/middleware";
import { newId } from "@/lib/history";
import type { User } from "@/lib/users";

interface UsersState {
	users: User[];
	add: (name: string, colour: string | null) => User;
	update: (id: string, changes: Partial<Pick<User, "name" | "colour">>) => void;
	/** only this list: deleteUser (users.actions.ts) removes their data too */
	remove: (id: string) => void;
	replaceAll: (users: User[]) => void;
}

// The people who train on this device, kept in localStorage with everything else.
export const useUsersStore = create<UsersState>()(
	persist(
		(set) => ({
			users: [],
			add: (name, colour) => {
				const user = { id: newId(), name: name.trim(), colour, createdAt: new Date().toISOString() };
				set((state) => ({ users: [...state.users, user] }));
				return user;
			},
			update: (id, changes) =>
				set((state) => ({
					users: state.users.map((u) =>
						u.id === id ? { ...u, ...changes, name: (changes.name ?? u.name).trim() } : u,
					),
				})),
			remove: (id) => set((state) => ({ users: state.users.filter((u) => u.id !== id) })),
			replaceAll: (users) => set({ users }),
		}),
		{ name: "breath.users" },
	),
);
