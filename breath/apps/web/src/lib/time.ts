/** Seconds as m:ss (or h:mm:ss past an hour); negative values are shown as 0:00. */
export function formatDuration(seconds: number): string {
	const total = Math.max(0, Math.round(seconds));
	const h = Math.floor(total / 3600);
	const m = Math.floor((total % 3600) / 60);
	const s = total % 60;
	const ss = String(s).padStart(2, "0");
	return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

/** A countdown's figure: whole seconds rounded up, so it reads 0:01 until the moment it ends. */
export function formatCountdown(ms: number): string {
	return formatDuration(Math.ceil(Math.max(0, ms) / 1000));
}

/** A stopwatch's figure, with tenths: 1:05.3. */
export function formatStopwatch(ms: number): string {
	const tenths = Math.floor(Math.max(0, ms) / 100);
	return `${formatDuration(Math.floor(tenths / 10))}.${tenths % 10}`;
}

/**
 * Reads what someone types for a duration: "1:30", "90", "1m30", "2m", "45s". Null when it isn't one.
 */
export function parseDuration(text: string): number | null {
	const value = text.trim().toLowerCase();
	if (value === "") return null;
	const clock = /^(\d+):([0-5]?\d)$/.exec(value);
	if (clock) return Number(clock[1]) * 60 + Number(clock[2]);
	const units = /^(?:(\d+)\s*m(?:in)?)?\s*(?:(\d+)\s*s(?:ec)?)?$/.exec(value);
	if (units && (units[1] || units[2])) return Number(units[1] ?? 0) * 60 + Number(units[2] ?? 0);
	if (/^\d+$/.test(value)) return Number(value);
	return null;
}

/** Today's date as YYYY-MM-DD, in this device's time zone. */
export function localDay(date: Date = new Date()): string {
	const y = date.getFullYear();
	const m = String(date.getMonth() + 1).padStart(2, "0");
	const d = String(date.getDate()).padStart(2, "0");
	return `${y}-${m}-${d}`;
}

/** A short date for lists and chart axes: 21 Dec, or 21 Dec 2025 in another year. */
export function shortDate(iso: string, now: Date = new Date()): string {
	const date = new Date(iso);
	return date.toLocaleDateString("en-GB", {
		day: "numeric",
		month: "short",
		year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
	});
}
