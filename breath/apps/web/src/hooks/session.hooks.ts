import { useCallback, useEffect, useRef, useState } from "react";
import { cue, silence, unlockAudio } from "@/lib/cues";
import {
	advance,
	countdownCue,
	currentStep,
	endStep,
	isFinished,
	markContraction,
	pause,
	remainingInStep,
	resume,
	type SessionState,
	type Step,
	startSession,
	stepCue,
	stop,
} from "@/lib/session";
import { useSessionStore } from "@/stores/session.store";
import { useWakeLock } from "./wake-lock.hooks";

/** How often the display updates: often enough for tenths of a second. */
const TICK_MS = 100;

interface Options {
	/** said when the session ends on its own; nothing is said when it's stopped */
	doneWords?: string;
}

/**
 * Runs a session's steps: the clock, the cues as each step starts and runs down, and the controls. The state
 * is worked out from the time on every tick (see session.ts), so it stays right if ticks come late.
 */
export function useSessionRunner(steps: Step[], { doneWords = "Session complete. Well done" }: Options = {}) {
	const [state, setState] = useState<SessionState | null>(null);
	const [now, setNow] = useState(() => Date.now());
	const stateRef = useRef<SessionState | null>(null);
	const lastSecond = useRef<{ index: number; second: number } | null>(null);
	const rounds = new Set(steps.map((step) => step.round)).size;

	const announce = useCallback(
		(previous: SessionState | null, next: SessionState) => {
			if (previous && previous.index === next.index) return;
			if (isFinished(next)) {
				if (!next.stopped) cue("done", doneWords);
				return;
			}
			const step = currentStep(next);
			if (step) cue(step.kind === "hold" ? "hold" : "breathe", stepCue(step, rounds));
		},
		[doneWords, rounds],
	);

	const update = useCallback(
		(change: (state: SessionState, now: number) => SessionState) => {
			const previous = stateRef.current;
			if (!previous) return;
			const at = Date.now();
			const next = change(previous, at);
			setNow(at);
			if (next === previous) return;
			stateRef.current = next;
			setState(next);
			announce(previous, next);
		},
		[announce],
	);

	const running = state !== null && !isFinished(state);

	useEffect(() => {
		if (!running) return;
		const id = setInterval(() => {
			update(advance);
			// The countdown cues, once for each whole second left
			const current = stateRef.current;
			const step = current && currentStep(current);
			if (!current || !step || current.pausedAt !== null) return;
			const second = Math.ceil(remainingInStep(current, Date.now()) / 1000);
			const last = lastSecond.current;
			if (last?.index === current.index && last.second === second) return;
			lastSecond.current = { index: current.index, second };
			if (last?.index !== current.index) return;
			const words = countdownCue(step, second);
			if (words) cue("tick", words);
		}, TICK_MS);
		return () => clearInterval(id);
	}, [running, update]);

	useEffect(() => silence, []);
	useWakeLock(running);
	// The user switcher is locked while a session runs, so it can't be saved to someone else partway
	useEffect(() => {
		if (!running) return;
		useSessionStore.setState({ active: true });
		return () => useSessionStore.setState({ active: false });
	}, [running]);

	const start = useCallback(() => {
		unlockAudio();
		const at = Date.now();
		const next = startSession(steps, at);
		stateRef.current = next;
		lastSecond.current = null;
		setNow(at);
		setState(next);
		announce(null, next);
	}, [steps, announce]);

	const reset = useCallback(() => {
		silence();
		stateRef.current = null;
		setState(null);
	}, []);

	return {
		state,
		now,
		start,
		reset,
		endStep: useCallback(() => update(endStep), [update]),
		contraction: useCallback(() => {
			if ("vibrate" in navigator) navigator.vibrate(30);
			update(markContraction);
		}, [update]),
		pause: useCallback(() => {
			silence();
			update(pause);
		}, [update]),
		resume: useCallback(() => update(resume), [update]),
		stop: useCallback(() => {
			silence();
			update(stop);
		}, [update]),
	};
}

export type SessionRunner = ReturnType<typeof useSessionRunner>;
