import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

/** Search params stay plain strings (?table=co2), as in the Accounts app, rather than the router's JSON. */
function parseSearch(search: string): Record<string, string> {
	return Object.fromEntries(new URLSearchParams(search));
}

function stringifySearch(search: Record<string, unknown>): string {
	const params = new URLSearchParams();
	for (const [key, value] of Object.entries(search)) {
		if (value === undefined || value === null || value === "") continue;
		params.set(key, String(value));
	}
	const qs = params.toString();
	return qs ? `?${qs}` : "";
}

function createConfiguredRouter() {
	return createTanStackRouter({
		routeTree,
		scrollRestoration: true,
		defaultPreload: "intent",
		parseSearch,
		stringifySearch,
	});
}

type ConfiguredRouter = ReturnType<typeof createConfiguredRouter>;

let globalRouter: ConfiguredRouter | null = null;

export function getRouter(): ConfiguredRouter {
	globalRouter ??= createConfiguredRouter();
	return globalRouter;
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ConfiguredRouter;
	}
}
