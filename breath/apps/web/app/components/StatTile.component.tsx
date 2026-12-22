/** A single figure with its label: the headline numbers above a page. */
export function StatTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
	return (
		<div className="rounded-xl border border-border bg-card p-3">
			<p className="text-xs text-muted-foreground">{label}</p>
			<p className="text-2xl font-bold tabular-nums">{value}</p>
			{hint && <p className="text-xs text-muted-foreground">{hint}</p>}
		</div>
	);
}
