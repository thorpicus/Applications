import { create } from "zustand";

/** The browser's offer to install the app (Chrome, Edge, Android), held until asked for. Not in Safari. */
interface BeforeInstallPromptEvent extends Event {
	prompt: () => Promise<void>;
	userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface InstallState {
	offer: BeforeInstallPromptEvent | null;
}

export const useInstallStore = create<InstallState>()(() => ({ offer: null }));

/** Listens for the offer from the start, as it comes once, early. Call before the app renders. */
export function listenForInstall(): void {
	window.addEventListener("beforeinstallprompt", (event) => {
		event.preventDefault();
		useInstallStore.setState({ offer: event as BeforeInstallPromptEvent });
	});
	window.addEventListener("appinstalled", () => useInstallStore.setState({ offer: null }));
}

/** Shows the browser's install dialog; true when installed. */
export async function install(): Promise<boolean> {
	const { offer } = useInstallStore.getState();
	if (!offer) return false;
	await offer.prompt();
	const { outcome } = await offer.userChoice;
	useInstallStore.setState({ offer: null });
	return outcome === "accepted";
}

/** Running as an installed app rather than in a browser tab. */
export function isInstalled(): boolean {
	return (
		window.matchMedia("(display-mode: standalone)").matches ||
		(navigator as Navigator & { standalone?: boolean }).standalone === true
	);
}
