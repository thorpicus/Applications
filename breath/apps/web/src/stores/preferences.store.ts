import { create } from "zustand";
import { persist } from "zustand/middleware";

export type UserTheme = "system" | "light" | "dark";

interface PreferencesState {
	theme: UserTheme;
	setTheme: (theme: UserTheme) => void;
	/** who is training on this device: one user at a time, by id (see users.hooks.ts) */
	userId: string | null;
	setUser: (userId: string) => void;
	/** beeps as each step starts and in the last seconds */
	sound: boolean;
	/** spoken cues ("Hold", "Breathe", the countdown) */
	voice: boolean;
	vibrate: boolean;
	/** keeps the screen on through a session */
	keepAwake: boolean;
	/** the paced-breathing pattern shown through a table's rests, or "none" */
	restGuide: string;
	/** the max hold test's breathe-up, in seconds */
	breatheUp: number;
	/** the safety notice has been read and accepted */
	safetyAccepted: boolean;
	set: (changes: Partial<Omit<PreferencesState, "set" | "setTheme" | "setUser" | "userId">>) => void;
}

// Kept in localStorage, so they survive a reload and work offline. They're this device's, not a user's: only
// the choice of user is here, as in the Accounts app.
export const usePreferencesStore = create<PreferencesState>()(
	persist(
		(set) => ({
			theme: "system",
			setTheme: (theme) => set({ theme }),
			userId: null,
			setUser: (userId) => set({ userId }),
			sound: true,
			voice: true,
			vibrate: true,
			keepAwake: true,
			restGuide: "relaxed",
			breatheUp: 120,
			safetyAccepted: false,
			set: (changes) => set(changes),
		}),
		{ name: "breath.preferences" },
	),
);
