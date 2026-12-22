import { Toaster } from "@breath/ui/shadcn/ui/sonner";
import { TooltipProvider } from "@breath/ui/shadcn/ui/tooltip";
import { RouterProvider } from "@tanstack/react-router";
import React from "react";
import ReactDOM from "react-dom/client";
import { listenForInstall } from "@/stores/install.store";
import { usePreferencesStore } from "@/stores/preferences.store";
import { ensureUsers } from "@/stores/users.actions";
import { ConfirmHost } from "./components/Confirm/ConfirmationDialog.component";
import { PwaUpdater } from "./components/Pwa/PwaUpdater.component";
import { SafetyGate } from "./components/Safety/SafetyGate.component";
import { PreferencesProvider } from "./PreferencesProvider";
import { getRouter } from "./router";
import "@breath/ui/styles/global.css";
import "./styles/app.css";

listenForInstall();
// There's always a user, and one is chosen; data from before users becomes the first one's
ensureUsers();

/** Notifications, each with a × to dismiss it (or swipe it away); they also go by themselves after a few seconds. */
function ThemedToaster() {
	const theme = usePreferencesStore((state) => state.theme);
	return (
		<Toaster theme={theme} closeButton toastOptions={{ closeButtonAriaLabel: "Dismiss notification" }} />
	);
}

const rootElement = document.getElementById("app");

if (rootElement && !rootElement.innerHTML) {
	ReactDOM.createRoot(rootElement).render(
		<React.StrictMode>
			<PreferencesProvider />
			<TooltipProvider>
				<RouterProvider router={getRouter()} />
			</TooltipProvider>
			<ThemedToaster />
			<ConfirmHost />
			<SafetyGate />
			<PwaUpdater />
		</React.StrictMode>,
	);
}
