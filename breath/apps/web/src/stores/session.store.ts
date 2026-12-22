import { create } from "zustand";

interface SessionState {
	/** a table or max hold test is under way: the user can't be changed until it ends */
	active: boolean;
}

export const useSessionStore = create<SessionState>()(() => ({ active: false }));
