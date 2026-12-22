// A user's colour: the sidebar takes it while only their data is shown, with text that reads on it. Pure, so tested.

/** "Alex Thorpe" → "AT"; "sam" → "S"; at most two letters, from the first and last words. */
export function initials(name: string): string {
	const words = name.trim().split(/\s+/).filter(Boolean);
	if (!words.length) return "?";
	const first = words[0]?.[0] ?? "";
	const last = words.length > 1 ? (words.at(-1)?.[0] ?? "") : "";
	return (first + last).toUpperCase();
}

/** "#1e6fd9" as red, green and blue (0–255); null when it isn't one. */
function rgb(hex: string): [number, number, number] | null {
	const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
	return m
		? [Number.parseInt(m[1] ?? "0", 16), Number.parseInt(m[2] ?? "0", 16), Number.parseInt(m[3] ?? "0", 16)]
		: null;
}

/** The colour's relative luminance (WCAG), 0 (black) to 1 (white). */
function luminance([r, g, b]: [number, number, number]): number {
	const c = (v: number) => {
		const s = v / 255;
		return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
	};
	return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b);
}

/** Black or white, whichever reads better on the colour. */
export function textOn(hex: string): "#000000" | "#ffffff" {
	const c = rgb(hex);
	if (!c) return "#ffffff";
	const l = luminance(c);
	// The contrast with white against with black: the larger wins
	return 1.05 / (l + 0.05) >= (l + 0.05) / 0.05 ? "#ffffff" : "#000000";
}

/** The sidebar's colours for a user's colour: its background, text inverted to read on it, and shades of both. */
export function sidebarColours(hex: string): Record<string, string> | null {
	if (!rgb(hex)) return null;
	const text = textOn(hex);
	return {
		"--sidebar": hex,
		"--sidebar-foreground": text,
		"--sidebar-accent": `color-mix(in srgb, ${text} 16%, ${hex})`,
		"--sidebar-accent-foreground": text,
		"--sidebar-border": `color-mix(in srgb, ${text} 22%, ${hex})`,
		"--sidebar-ring": text,
	};
}

/** The sidebar's variable names, to put back when no colour applies. */
export const SIDEBAR_VARS = [
	"--sidebar",
	"--sidebar-foreground",
	"--sidebar-accent",
	"--sidebar-accent-foreground",
	"--sidebar-border",
	"--sidebar-ring",
];
