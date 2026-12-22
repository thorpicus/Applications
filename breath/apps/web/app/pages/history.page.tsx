import { Button } from "@breath/ui/shadcn/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@breath/ui/shadcn/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@breath/ui/shadcn/ui/toggle-group";
import { Link } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useHistory } from "@/hooks/users.hooks";
import { boltBand } from "@/lib/bolt";
import {
	bestMax,
	calmHolds,
	contractionOnset,
	type HistoryEntry,
	latest,
	sortEntries,
	streak,
	type TableEntry,
	trend,
} from "@/lib/history";
import { formatDuration, shortDate } from "@/lib/time";
import { confirmAction } from "@/stores/confirm.store";
import { StatTile } from "../components/StatTile.component";
import { TrendChart } from "../components/TrendChart.component";

type Filter = "all" | "table" | "max" | "bolt";

const percent = (value: number) => `${Math.round(value * 100)}%`;
const seconds = (value: number) => formatDuration(value);

/** Progress over time, and every session, test and score. */
export function HistoryPage() {
	const { entries, remove } = useHistory();
	const [filter, setFilter] = useState<Filter>("all");

	if (entries.length === 0) {
		return (
			<Card>
				<CardHeader>
					<CardTitle>Nothing here yet</CardTitle>
					<CardDescription>
						Tables, max hold tests and BOLT scores are kept here, on this device, so you can see them improve.
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-wrap gap-2">
					<Button asChild>
						<Link to="/">Do a table</Link>
					</Button>
					<Button asChild variant="outline">
						<Link to="/bolt">Measure your BOLT score</Link>
					</Button>
				</CardContent>
			</Card>
		);
	}

	const best = bestMax(entries);
	const bolt = latest(entries, "bolt");
	const maxTrend = trend(entries, (e) => (e.type === "max" ? e.seconds : null));
	const boltTrend = trend(entries, (e) => (e.type === "bolt" ? e.seconds : null));
	const onsetTrend = trend(entries, (e) =>
		e.type === "table" && e.kind === "co2" ? contractionOnset(e) : null,
	);
	const tables = entries.filter((e) => e.type === "table").length;
	const shown = sortEntries(entries).filter((e) => filter === "all" || e.type === filter);

	return (
		<>
			<div className="grid grid-cols-2 gap-3 md:grid-cols-4">
				<StatTile label="Best max hold" value={best ? formatDuration(best.seconds) : "–"} />
				<StatTile
					label="Latest BOLT"
					value={bolt ? `${bolt.seconds}s` : "–"}
					hint={bolt ? boltBand(bolt.seconds).label : undefined}
				/>
				<StatTile label="Tables done" value={String(tables)} />
				<StatTile label="Days in a row" value={String(streak(entries))} />
			</div>

			<div className="grid gap-4 lg:grid-cols-3">
				<ChartCard
					title="Max hold"
					description="Your tested static holds."
					points={maxTrend}
					format={seconds}
					label="Held"
				/>
				<ChartCard
					title="BOLT score"
					description="Seconds to the first urge to breathe. Goal: 40."
					points={boltTrend}
					format={(v) => `${v}s`}
					label="BOLT"
				/>
				<ChartCard
					title="CO₂ tolerance"
					description="When contractions start in CO₂ table holds, as a share of the hold. Later is better."
					points={onsetTrend}
					format={percent}
					label="First contraction"
					share
				/>
			</div>

			<section className="flex flex-col gap-3">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h2 className="text-lg font-semibold">Every session</h2>
					<ToggleGroup
						type="single"
						variant="outline"
						size="sm"
						value={filter}
						onValueChange={(value) => value && setFilter(value as Filter)}
						aria-label="Show"
					>
						<ToggleGroupItem value="all">All</ToggleGroupItem>
						<ToggleGroupItem value="table">Tables</ToggleGroupItem>
						<ToggleGroupItem value="max">Max holds</ToggleGroupItem>
						<ToggleGroupItem value="bolt">BOLT</ToggleGroupItem>
					</ToggleGroup>
				</div>
				<ul className="flex flex-col divide-y divide-border rounded-xl border border-border bg-card">
					{shown.map((entry) => (
						<li key={entry.id} className="flex items-start gap-3 p-3">
							<div className="min-w-0 flex-1">
								<EntrySummary entry={entry} />
							</div>
							<Button
								variant="ghost"
								size="icon"
								aria-label="Delete"
								onClick={async () => {
									if (await confirmAction({ message: "Delete this from your history?" })) remove(entry.id);
								}}
							>
								<Trash2 />
							</Button>
						</li>
					))}
				</ul>
			</section>
		</>
	);
}

function ChartCard({
	title,
	description,
	points,
	format,
	label,
	share,
}: {
	title: string;
	description: string;
	points: { at: string; value: number }[];
	format: (value: number) => string;
	label: string;
	share?: boolean;
}) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>{title}</CardTitle>
				<CardDescription>{description}</CardDescription>
			</CardHeader>
			<CardContent>
				{points.length >= 2 ? (
					<TrendChart points={points} format={format} label={label} share={share} />
				) : (
					<p className="text-sm text-muted-foreground">
						{points.length === 1
							? `One so far: ${format(points[0]?.value ?? 0)}. The trend shows from the second.`
							: "None yet."}
					</p>
				)}
			</CardContent>
		</Card>
	);
}

function EntrySummary({ entry }: { entry: HistoryEntry }) {
	const when = `${shortDate(entry.at)}, ${new Date(entry.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
	if (entry.type === "bolt") {
		return (
			<>
				<p className="font-medium">
					BOLT score <span className="tabular-nums">{entry.seconds}s</span>
				</p>
				<p className="text-sm text-muted-foreground">
					{when} · {boltBand(entry.seconds).label}
				</p>
			</>
		);
	}
	if (entry.type === "max") {
		const first = entry.contractions[0];
		return (
			<>
				<p className="font-medium">
					Max hold <span className="tabular-nums">{formatDuration(entry.seconds)}</span>
				</p>
				<p className="text-sm text-muted-foreground">
					{when} · {formatDuration(entry.breatheUp)} breathe-up ·{" "}
					{first !== undefined
						? `first contraction at ${formatDuration(first)}, ${entry.contractions.length} in all`
						: "no contractions"}
				</p>
			</>
		);
	}
	return <TableSummary entry={entry} when={when} />;
}

function TableSummary({ entry, when }: { entry: TableEntry; when: string }) {
	const onset = contractionOnset(entry);
	const contractions = entry.holds.reduce((sum, hold) => sum + hold.contractions.length, 0);
	return (
		<>
			<p className="font-medium">
				{entry.name}
				{!entry.completed && <span className="ml-2 text-xs text-muted-foreground">stopped early</span>}
			</p>
			<p className="text-sm text-muted-foreground">
				{when} · {entry.holds.length} of {entry.rounds.length} holds · {contractions} contractions
				{onset !== null && ` · first at ${percent(onset)} of the hold`} · {calmHolds(entry)} without any
				{entry.pb ? ` · built from a ${formatDuration(entry.pb)} best` : ""}
			</p>
		</>
	);
}
