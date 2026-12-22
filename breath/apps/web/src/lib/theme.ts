import type { UserTheme } from "@/stores/preferences.store";

export const DARK_MODE_MEDIA_QUERY = "(prefers-color-scheme: dark)";

export type ResolvedTheme = "light" | "dark";

function resolveTheme(
	theme: UserTheme,
	prefersDark = window.matchMedia(DARK_MODE_MEDIA_QUERY).matches,
): ResolvedTheme {
	if (theme !== "system") return theme;
	return prefersDark ? "dark" : "light";
}

/** Swaps the `.dark` class on <html>, which re-points the design token variables. */
export function applyTheme(theme: UserTheme): ResolvedTheme {
	const resolved = resolveTheme(theme);
	document.documentElement.classList.toggle("dark", resolved === "dark");
	document.documentElement.style.colorScheme = resolved;
	return resolved;
}
