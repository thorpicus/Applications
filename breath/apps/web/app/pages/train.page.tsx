import { Button } from "@breath/ui/shadcn/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@breath/ui/shadcn/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@breath/ui/shadcn/ui/collapsible";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Info, Play, SlidersHorizontal } from "lucide-react";
import { useHistory, useTraining } from "@/hooks/users.hooks";
import { bestMax, latest, streak, tablesOnDay } from "@/lib/history";
import { co2Table, o2Table, type Round, tableDuration } from "@/lib/tables";
import { formatDuration } from "@/lib/time";
import { PbCard } from "../components/PbCard.component";
import { RoundsTable } from "../components/RoundsTable.component";
import { StatTile } from "../components/StatTile.component";

/** Start a table: the CO₂ and O₂ tables built from your personal best, and any tables of your own. */
export function TrainPage() {
	const { pb, co2, o2, custom } = useTraining();
	const { entries } = useHistory();
	const today = tablesOnDay(entries);
	const bolt = latest(entries, "bolt");
	const best = bestMax(entries);
	const days = streak(entries);

	return (
		<>
			<div className="grid grid-cols-2 gap-3 md:grid-cols-4">
				<StatTile label="Personal best" value={pb ? formatDuration(pb) : "–"} />
				<StatTile label="Best tested hold" value={best ? formatDuration(best.seconds) : "–"} />
				<StatTile label="Latest BOLT" value={bolt ? `${bolt.seconds}s` : "–"} />
				<StatTile label="Days in a row" value={String(days)} />
			</div>

			{today.length > 0 && (
				<p className="flex items-start gap-2 rounded-lg border border-border bg-card p-3 text-sm">
					<Info className="mt-0.5 size-4 shrink-0 text-info" aria-hidden="true" />
					<span>
						You've done {today.length === 1 ? `a ${today[0]?.name}` : `${today.length} tables`} today. One
						table a day is plenty: rest, or try paced breathing instead.
					</span>
				</p>
			)}

			{/* In one place, set or not: moving it as the first valid time is typed would lose the field mid-entry */}
			<PbCard />

			<div className="grid gap-4 md:grid-cols-2">
				<TableCard
					id="co2"
					title="CO₂ table"
					description="Holds stay the same while the rests get shorter. Builds tolerance of the urge to breathe."
					rounds={pb ? co2Table(pb, co2) : null}
				/>
				<TableCard
					id="o2"
					title="O₂ table"
					description="Rests stay the same while the holds get longer. Builds tolerance of low oxygen."
					rounds={pb ? o2Table(pb, o2) : null}
				/>
				{custom.map((table) => (
					<TableCard
						key={table.id}
						id={table.id}
						title={table.name}
						description="Your own table."
						rounds={table.rounds}
					/>
				))}
			</div>

			<div className="flex flex-wrap gap-2">
				<Button asChild variant="outline">
					<Link to="/tables">
						<SlidersHorizontal /> Adjust tables or make your own
					</Link>
				</Button>
			</div>
		</>
	);
}

function TableCard({
	id,
	title,
	description,
	rounds,
}: {
	id: string;
	title: string;
	description: string;
	rounds: Round[] | null;
}) {
	const holds = rounds?.map((round) => round.hold) ?? [];
	const rests = rounds?.map((round) => round.rest) ?? [];
	const range = (values: number[]) => {
		const lo = Math.min(...values);
		const hi = Math.max(...values);
		return lo === hi
			? formatDuration(lo)
			: `${formatDuration(values[0] ?? lo)} → ${formatDuration(values.at(-1) ?? hi)}`;
	};
	return (
		<Card className="flex flex-col">
			<CardHeader>
				<CardTitle>{title}</CardTitle>
				<CardDescription>{description}</CardDescription>
			</CardHeader>
			<CardContent className="flex-1">
				{rounds ? (
					<>
						<dl className="grid grid-cols-3 gap-2 text-sm">
							<div>
								<dt className="text-muted-foreground">Rounds</dt>
								<dd className="font-semibold tabular-nums">{rounds.length}</dd>
							</div>
							<div>
								<dt className="text-muted-foreground">Holds</dt>
								<dd className="font-semibold tabular-nums">{range(holds)}</dd>
							</div>
							<div>
								<dt className="text-muted-foreground">Rests</dt>
								<dd className="font-semibold tabular-nums">{range(rests)}</dd>
							</div>
						</dl>
						<Collapsible className="mt-3">
							<CollapsibleTrigger className="group flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
								<ChevronRight className="size-4 transition-transform group-data-[state=open]:rotate-90" />
								Every round
							</CollapsibleTrigger>
							<CollapsibleContent className="pt-2">
								<RoundsTable rounds={rounds} />
							</CollapsibleContent>
						</Collapsible>
					</>
				) : (
					<p className="text-sm text-muted-foreground">Set your personal best to build this table.</p>
				)}
			</CardContent>
			<CardFooter className="justify-between gap-2">
				<span className="text-sm text-muted-foreground tabular-nums">
					{rounds ? `${formatDuration(tableDuration(rounds))} in all` : ""}
				</span>
				{rounds ? (
					<Button asChild>
						<Link to="/session" search={{ table: id }}>
							<Play /> Start
						</Link>
					</Button>
				) : (
					<Button disabled>
						<Play /> Start
					</Button>
				)}
			</CardFooter>
		</Card>
	);
}
