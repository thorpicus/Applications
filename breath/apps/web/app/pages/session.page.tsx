import { Button } from "@breath/ui/shadcn/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@breath/ui/shadcn/ui/card";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, Play, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSessionRunner } from "@/hooks/session.hooks";
import { type ResolvedTable, useTable } from "@/hooks/tables.hooks";
import { useHistory, useTraining } from "@/hooks/users.hooks";
import { patternById } from "@/lib/breathing";
import { holdRecord, newId } from "@/lib/history";
import { buildSteps, firstContractionShares, heldRounds, isFinished, type SessionState } from "@/lib/session";
import { tableDuration, unsafeRounds } from "@/lib/tables";
import { formatDuration } from "@/lib/time";
import { usePreferencesStore } from "@/stores/preferences.store";
import { RoundsTable } from "../components/RoundsTable.component";
import { SessionView } from "../components/Session/SessionView.component";
import { StatTile } from "../components/StatTile.component";

/** Runs a table: ready to start, under way, then what happened. */
export function SessionPage({ tableId }: { tableId: string | undefined }) {
	const live = useTable(tableId);
	// The table as it was when started: changing the settings meanwhile doesn't change a session under way
	const [table, setTable] = useState<ResolvedTable | null>(null);
	const shown = table ?? live;

	if (!shown) {
		return (
			<Card>
				<CardHeader>
					<CardTitle>Nothing to run</CardTitle>
					<CardDescription>
						{tableId === "co2" || tableId === "o2"
							? "Set your personal best first: the table is built from it."
							: "That table doesn't exist any more."}
					</CardDescription>
				</CardHeader>
				<CardContent>
					<Button asChild>
						<Link to="/">Back to tables</Link>
					</Button>
				</CardContent>
			</Card>
		);
	}
	return <TableSession table={shown} onStart={() => setTable(shown)} />;
}

function TableSession({ table, onStart }: { table: ResolvedTable; onStart: () => void }) {
	const steps = useMemo(() => buildSteps(table.rounds), [table.rounds]);
	const runner = useSessionRunner(steps);
	const guide = patternById(usePreferencesStore((state) => state.restGuide));
	const { pb } = useTraining();
	const { userId, add } = useHistory();
	const saved = useRef(false);
	/** whose session it is, and their best then: the user can't change during one, but it's saved as it began */
	const startedBy = useRef({ userId, pb });
	const { state } = runner;

	// Saves the session to the history once it's over, if any hold was started
	useEffect(() => {
		if (!state || !isFinished(state) || saved.current) return;
		saved.current = true;
		const held = heldRounds(state);
		if (held.length === 0) return;
		add({
			type: "table",
			id: newId(),
			at: new Date(state.startedAt).toISOString(),
			name: table.name,
			kind: table.kind,
			rounds: table.rounds,
			holds: held.map((hold) => holdRecord({ ...hold, held: hold.held ?? 0 })),
			completed: !state.stopped,
			userId: startedBy.current.userId,
			pb: startedBy.current.pb,
		});
	}, [state, add, table]);

	if (!state) {
		const flagged = unsafeRounds(table.rounds, pb);
		return (
			<div className="mx-auto flex w-full max-w-md flex-col gap-4">
				<Card>
					<CardHeader>
						<CardTitle>{table.name}</CardTitle>
						<CardDescription>
							{table.rounds.length} rounds, {formatDuration(tableDuration(table.rounds))} in all. Each round:
							breathe, then hold. Tap <strong>Contraction</strong> each time your diaphragm spasms during a
							hold.
						</CardDescription>
					</CardHeader>
					<CardContent className="flex flex-col gap-4">
						{flagged.length > 0 && (
							<p className="flex gap-2 text-sm text-destructive">
								<TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
								Some holds are longer than 80% of your personal best. Shorten them unless you're sure.
							</p>
						)}
						<RoundsTable rounds={table.rounds} flagged={flagged} />
						<p className="text-sm text-muted-foreground">
							Sit or lie down, somewhere safe and away from water. Breathe calmly; don't hyperventilate.
						</p>
						<Button
							size="lg"
							className="h-14 text-lg"
							onClick={() => {
								saved.current = false;
								startedBy.current = { userId, pb };
								onStart();
								runner.start();
							}}
						>
							<Play /> Start
						</Button>
					</CardContent>
				</Card>
			</div>
		);
	}

	if (isFinished(state)) return <SessionSummary table={table} state={state} onAgain={runner.reset} />;

	return <SessionView runner={runner} rounds={table.rounds} guide={guide} />;
}

function SessionSummary({
	table,
	state,
	onAgain,
}: {
	table: ResolvedTable;
	state: SessionState;
	onAgain: () => void;
}) {
	const held = heldRounds(state);
	const contractions = held.reduce((sum, hold) => sum + hold.contractions.length, 0);
	const shares = firstContractionShares(held);
	const onset = shares.length ? shares.reduce((a, b) => a + b, 0) / shares.length : null;
	const calm = held.filter((hold) => hold.contractions.length === 0).length;

	return (
		<div className="mx-auto flex w-full max-w-xl flex-col gap-4">
			<div className="flex items-center gap-2">
				<CheckCircle2 className="size-6 text-success" aria-hidden="true" />
				<h2 className="text-xl font-semibold">
					{state.stopped ? `${table.name} stopped` : `${table.name} complete`}
				</h2>
			</div>
			<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
				<StatTile label="Holds" value={`${held.length} of ${state.holds.length}`} />
				<StatTile label="Contractions" value={String(contractions)} />
				<StatTile
					label="First contraction"
					value={onset === null ? "–" : `${Math.round(onset * 100)}%`}
					hint="of the hold, on average"
				/>
				<StatTile label="Holds without any" value={String(calm)} />
			</div>
			<div className="rounded-xl border border-border bg-card p-3">
				<RoundsTable rounds={table.rounds} results={state.holds} />
			</div>
			<p className="text-sm text-muted-foreground">
				Saved to your history. As your CO₂ tolerance grows, contractions start later in each hold.
			</p>
			<div className="flex flex-wrap gap-2">
				<Button asChild>
					<Link to="/history">See progress</Link>
				</Button>
				<Button variant="outline" onClick={onAgain}>
					Back to start
				</Button>
				<Button asChild variant="ghost">
					<Link to="/">All tables</Link>
				</Button>
			</div>
		</div>
	);
}
