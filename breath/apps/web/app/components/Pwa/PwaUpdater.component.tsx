import { useRegisterSW } from "virtual:pwa-register/react";
import { useEffect } from "react";
import { toast } from "sonner";

/**
 * Registers the service worker that keeps the app working offline. When a new version has downloaded it
 * offers to reload, rather than reloading itself: a table may be under way.
 */
export function PwaUpdater() {
	const {
		needRefresh: [needRefresh],
		offlineReady: [offlineReady, setOfflineReady],
		updateServiceWorker,
	} = useRegisterSW({
		onRegisteredSW(_url, registration) {
			// Look for a new version every hour while the app stays open
			if (registration) setInterval(() => void registration.update(), 60 * 60 * 1000);
		},
	});

	useEffect(() => {
		if (!offlineReady) return;
		toast.success("Ready to work offline");
		setOfflineReady(false);
	}, [offlineReady, setOfflineReady]);

	useEffect(() => {
		if (!needRefresh) return;
		toast("A new version is ready", {
			duration: Number.POSITIVE_INFINITY,
			action: { label: "Reload", onClick: () => void updateServiceWorker(true) },
		});
	}, [needRefresh, updateServiceWorker]);

	return null;
}
