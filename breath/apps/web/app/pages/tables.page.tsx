import { Button } from "@breath/ui/shadcn/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@breath/ui/shadcn/ui/card";
import { Input } from "@breath/ui/shadcn/ui/input";
import { Link } from "@tanstack/react-router";
import { Copy, Pencil, Play, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useTraining } from "@/hooks/users.hooks";
import { co2Table, o2Table, type Round, starterRounds, tableDuration, unsafeRounds } from "@/lib/tables";
import { formatDuration } from "@/lib/time";
import type { CustomTable } from "@/lib/users";
import { confirmAction } from "@/stores/confirm.store";
import { DurationInput } from "../components/DurationInput.component";
import { NumberInput } from "../components/NumberInput.component";
import { RoundsTable } from "../components/RoundsTable.component";

/** Adjust how the CO₂ and O₂ tables are built, and make tables of your own. */
export function TablesPage() {
	const { pb, co2, o2, setCo2, setO2, resetTables, custom, removeCustom } = useTraining();
	const [editing, setEditing] = useState<(Omit<CustomTable, "id"> & { id?: string }) | null>(null);

	return (
		<>
			{!pb && (
				<p className="rounded-lg border border-border bg-card p-3 text-sm">
					Set your personal best on the{" "}
					<Link to="/" className="underline">
						Tables
					</Link>{" "}
					page, or measure it with the{" "}
					<Link to="/max" className="underline">
						max hold test
					</Link>
					, to see the tables these settings make.
				</p>
			)}
			<div className="grid gap-4 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>CO₂ table</CardTitle>
						<CardDescription>
							Same hold each round; the rest shrinks by a step each round. Make it harder with a longer hold
							or a bigger step.
						</CardDescription>
					</CardHeader>
					<CardContent className="flex flex-col gap-4">
						<div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
							<NumberInput
								label="Rounds"
								value={co2.rounds}
								min={2}
								max={12}
								onChange={(rounds) => setCo2({ rounds })}
							/>
							<NumberInput
								label="Hold, % of best"
								suffix="%"
								value={Math.round(co2.holdShare * 100)}
								min={20}
								max={80}
								step={5}
								onChange={(share) => setCo2({ holdShare: share / 100 })}
							/>
							<DurationInput
								label="First rest"
								value={co2.startRest}
								min={15}
								max={300}
								onChange={(startRest) => setCo2({ startRest })}
							/>
							<DurationInput
								label="Shorter by"
								value={co2.restStep}
								min={0}
								max={60}
								onChange={(restStep) => setCo2({ restStep })}
							/>
							<DurationInput
								label="Shortest rest"
								value={co2.minRest}
								min={5}
								max={300}
								onChange={(minRest) => setCo2({ minRest })}
							/>
						</div>
						{pb && <Preview rounds={co2Table(pb, co2)} />}
					</CardContent>
				</Card>
				<Card>
					<CardHeader>
						<CardTitle>O₂ table</CardTitle>
						<CardDescription>
							Same rest each round; the hold grows from the first share of your best to the last. Never past
							80%.
						</CardDescription>
					</CardHeader>
					<CardContent className="flex flex-col gap-4">
						<div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
							<NumberInput
								label="Rounds"
								value={o2.rounds}
								min={2}
								max={12}
								onChange={(rounds) => setO2({ rounds })}
							/>
							<DurationInput
								label="Rest"
								value={o2.rest}
								min={30}
								max={300}
								onChange={(rest) => setO2({ rest })}
							/>
							<NumberInput
								label="First hold"
								suffix="%"
								value={Math.round(o2.startShare * 100)}
								min={20}
								max={80}
								step={5}
								onChange={(share) => setO2({ startShare: share / 100 })}
							/>
							<NumberInput
								label="Last hold"
								suffix="%"
								value={Math.round(o2.endShare * 100)}
								min={20}
								max={80}
								step={5}
								onChange={(share) => setO2({ endShare: share / 100 })}
							/>
						</div>
						{pb && <Preview rounds={o2Table(pb, o2)} />}
					</CardContent>
				</Card>
			</div>
			<div>
				<Button variant="ghost" onClick={resetTables}>
					<RotateCcw /> Back to the standard tables
				</Button>
			</div>

			<section className="flex flex-col gap-3">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h2 className="text-lg font-semibold">Your tables</h2>
					<div className="flex flex-wrap gap-2">
						{pb && (
							<>
								<Button
									variant="outline"
									size="sm"
									onClick={() => setEditing({ name: "My CO₂ table", rounds: co2Table(pb, co2) })}
								>
									<Copy /> Start from the CO₂ table
								</Button>
								<Button
									variant="outline"
									size="sm"
									onClick={() => setEditing({ name: "My O₂ table", rounds: o2Table(pb, o2) })}
								>
									<Copy /> Start from the O₂ table
								</Button>
							</>
						)}
						<Button size="sm" onClick={() => setEditing({ name: "My table", rounds: starterRounds(pb) })}>
							<Plus /> New table
						</Button>
					</div>
				</div>

				{editing && (
					<TableEditor
						key={editing.id ?? editing.name}
						table={editing}
						pb={pb}
						onDone={() => setEditing(null)}
					/>
				)}

				{custom.length === 0 && !editing && (
					<p className="text-sm text-muted-foreground">
						None yet. Make one for a pattern of your own: a one-breath table, longer rests, a pyramid.
					</p>
				)}
				<div className="grid gap-3 md:grid-cols-2">
					{custom.map((table) => (
						<Card key={table.id}>
							<CardHeader>
								<CardTitle>{table.name}</CardTitle>
								<CardDescription>
									{table.rounds.length} rounds · {formatDuration(tableDuration(table.rounds))}
								</CardDescription>
							</CardHeader>
							<CardFooter className="flex flex-wrap gap-2">
								<Button asChild size="sm">
									<Link to="/session" search={{ table: table.id }}>
										<Play /> Start
									</Link>
								</Button>
								<Button size="sm" variant="outline" onClick={() => setEditing(table)}>
									<Pencil /> Edit
								</Button>
								<Button
									size="sm"
									variant="ghost"
									onClick={async () => {
										const ok = await confirmAction({ message: `Delete “${table.name}”? Its history stays.` });
										if (ok) removeCustom(table.id);
									}}
								>
									<Trash2 /> Delete
								</Button>
							</CardFooter>
						</Card>
					))}
				</div>
			</section>
		</>
	);
}

function Preview({ rounds }: { rounds: Round[] }) {
	return (
		<div>
			<RoundsTable rounds={rounds} />
			<p className="mt-2 text-sm text-muted-foreground tabular-nums">
				{formatDuration(tableDuration(rounds))} in all
			</p>
		</div>
	);
}

function TableEditor({
	table,
	pb,
	onDone,
}: {
	table: Omit<CustomTable, "id"> & { id?: string };
	pb: number | null;
	onDone: () => void;
}) {
	const { saveCustom } = useTraining();
	const [name, setName] = useState(table.name);
	const [rounds, setRounds] = useState<Round[]>(table.rounds);
	const flagged = unsafeRounds(rounds, pb);
	const setRound = (index: number, change: Partial<Round>) =>
		setRounds(rounds.map((round, i) => (i === index ? { ...round, ...change } : round)));

	return (
		<Card className="border-primary">
			<CardHeader>
				<CardTitle>{table.id ? "Edit table" : "New table"}</CardTitle>
				<CardDescription>Each round breathes for its rest, then holds.</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col gap-3">
				<div>
					<label htmlFor="table-name" className="mb-1 block text-sm font-medium">
						Name
					</label>
					<Input id="table-name" value={name} onChange={(event) => setName(event.target.value)} />
				</div>
				<ol className="flex flex-col gap-2">
					{rounds.map((round, i) => (
						<li key={i} className="flex items-end gap-2">
							<span className="w-8 pb-2 text-sm text-muted-foreground tabular-nums">{i + 1}</span>
							<DurationInput
								label="Breathe"
								value={round.rest}
								min={0}
								max={600}
								onChange={(rest) => setRound(i, { rest })}
								className="w-24"
							/>
							<DurationInput
								label="Hold"
								value={round.hold}
								min={5}
								max={900}
								onChange={(hold) => setRound(i, { hold })}
								className="w-24"
							/>
							{flagged.includes(i) && <span className="pb-2 text-xs text-destructive">over 80% of best</span>}
							<Button
								variant="ghost"
								size="icon"
								className="ml-auto"
								aria-label={`Remove round ${i + 1}`}
								disabled={rounds.length <= 1}
								onClick={() => setRounds(rounds.filter((_, j) => j !== i))}
							>
								<X />
							</Button>
						</li>
					))}
				</ol>
				<div>
					<Button
						variant="outline"
						size="sm"
						disabled={rounds.length >= 20}
						onClick={() => setRounds([...rounds, rounds.at(-1) ?? { rest: 120, hold: 30 }])}
					>
						<Plus /> Add a round
					</Button>
				</div>
				<p className="text-sm text-muted-foreground tabular-nums">
					{formatDuration(tableDuration(rounds))} in all
				</p>
			</CardContent>
			<CardFooter className="gap-2">
				<Button
					disabled={name.trim() === "" || rounds.length === 0}
					onClick={() => {
						saveCustom({ id: table.id, name: name.trim(), rounds });
						toast.success(`Saved “${name.trim()}”`);
						onDone();
					}}
				>
					Save
				</Button>
				<Button variant="ghost" onClick={onDone}>
					Cancel
				</Button>
			</CardFooter>
		</Card>
	);
}
