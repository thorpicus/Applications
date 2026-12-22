import { useEffect } from "react";
import { usePreferencesStore } from "@/stores/preferences.store";

/**
 * Keeps the screen on while `active` (and the preference allows it), so a session isn't cut off by the screen
 * locking. The browser lets go of the lock when the page is hidden; it's taken again on coming back.
 */
export function useWakeLock(active: boolean): void {
	const keepAwake = usePreferencesStore((state) => state.keepAwake);

	useEffect(() => {
		if (!active || !keepAwake || !("wakeLock" in navigator)) return;
		let sentinel: WakeLockSentinel | null = null;
		let cancelled = false;

		const request = async () => {
			try {
				const lock = await navigator.wakeLock.request("screen");
				if (cancelled) await lock.release();
				else sentinel = lock;
			} catch {
				// Refused (low battery, not visible): the session carries on regardless
			}
		};
		const onVisible = () => {
			if (document.visibilityState === "visible") void request();
		};

		void request();
		document.addEventListener("visibilitychange", onVisible);
		return () => {
			cancelled = true;
			document.removeEventListener("visibilitychange", onVisible);
			void sentinel?.release();
		};
	}, [active, keepAwake]);
}
