import { Button } from "@breath/ui/shadcn/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@breath/ui/shadcn/ui/card";
import { Link } from "@tanstack/react-router";
import { Play, Trophy } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useSessionRunner } from "@/hooks/session.hooks";
import { useHistory, useTraining } from "@/hooks/users.hooks";
import { patternById } from "@/lib/breathing";
import { bestMax, newId } from "@/lib/history";
import { isFinished, type Step } from "@/lib/session";
import { formatDuration } from "@/lib/time";
import { usePreferencesStore } from "@/stores/preferences.store";
import { trainingFor, useTrainingStore } from "@/stores/training.store";
import { DurationInput } from "../components/DurationInput.component";
import { SessionView } from "../components/Session/SessionView.component";
import { StatTile } from "../components/StatTile.component";

const STEPS_INFO = [
	"Sit or lie down, relaxed, away from water.",
	"Breathe calmly through the breathe-up, following the guide: slow, with long breaths out. Don't hyperventilate.",
	"At the end, take a full (not forced) breath in and hold. The clock counts up.",
	"Tap Contraction at each one, then Breathe when you're ready to stop. Stop well before you feel unwell.",
];

/**
 * The max static hold: a breathe-up, then one hold as long as is comfortable. It sets the personal best the
 * tables are built from.
 */
export function MaxPage() {
	const breatheUp = usePreferencesStore((state) => state.breatheUp);
	const setPreferences = usePreferencesStore((state) => state.set);
	const guide = patternById("relaxed");
	const steps = useMemo<Step[]>(
		() => [
			{ kind: "breathe", duration: breatheUp * 1000, round: 0 },
			{ kind: "hold", duration: Number.POSITIVE_INFINITY, round: 0 },
		],
		[breatheUp],
	);
	const runner = useSessionRunner(steps, { doneWords: "Breathe. Recovery breaths" });
	const { pb, setPb } = useTraining();
	const { userId, entries, add } = useHistory();
	/** whose test it is: the user can't change during one, but it's saved as it began */
	const startedBy = useRef(userId);
	const [result, setResult] = useState<{ seconds: number; contractions: number[]; record: boolean } | null>(
		null,
	);
	const saved = useRef(false);
	const { state } = runner;

	useEffect(() => {
		if (!state || !isFinished(state) || saved.current) return;
		saved.current = true;
		const hold = state.holds[0];
		if (!hold || hold.held === null || hold.held < 1000) return;
		const seconds = Math.round(hold.held / 1000);
		const contractions = hold.contractions.map((ms) => Math.round(ms / 100) / 10);
		const who = startedBy.current;
		const previous = bestMax(entries);
		const record = !previous || seconds > previous.seconds;
		add({
			type: "max",
			id: newId(),
			at: new Date().toISOString(),
			userId: who,
			seconds,
			contractions,
			breatheUp,
		});
		setResult({ seconds, contractions, record });
		const training = useTrainingStore.getState();
		const best = trainingFor(training.byUser, who).pb;
		if (!best || seconds > best) {
			training.setPb(who, seconds);
			toast.success(`Personal best set to ${formatDuration(seconds)}`);
		}
	}, [state, entries, add, breatheUp]);

	if (state && !isFinished(state)) return <SessionView runner={runner} guide={guide} />;

	if (state && result) {
		return (
			<div className="mx-auto flex w-full max-w-md flex-col gap-4">
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							{result.record && <Trophy className="size-5 text-warning" aria-hidden="true" />}
							{result.record ? "New best hold" : "Hold recorded"}
						</CardTitle>
						<CardDescription>Take a few slow recovery breaths before you do anything else.</CardDescription>
					</CardHeader>
					<CardContent className="flex flex-col gap-4">
						<div className="grid grid-cols-2 gap-3">
							<StatTile label="Held" value={formatDuration(result.seconds)} />
							<StatTile
								label="First contraction"
								value={result.contractions[0] !== undefined ? formatDuration(result.contractions[0]) : "none"}
								hint={result.contractions.length ? `${result.contractions.length} in all` : undefined}
							/>
						</div>
						<p className="text-sm">
							Tables are built from a personal best of <strong>{pb ? formatDuration(pb) : "–"}</strong>.
						</p>
						<div className="flex flex-wrap gap-2">
							{pb !== result.seconds && (
								<Button variant="outline" onClick={() => setPb(result.seconds)}>
									Use {formatDuration(result.seconds)} for my tables
								</Button>
							)}
							<Button asChild>
								<Link to="/">Go to tables</Link>
							</Button>
							<Button
								variant="ghost"
								onClick={() => {
									setResult(null);
									runner.reset();
								}}
							>
								Done
							</Button>
						</div>
					</CardContent>
				</Card>
			</div>
		);
	}

	return (
		<div className="mx-auto flex w-full max-w-md flex-col gap-4">
			<Card>
				<CardHeader>
					<CardTitle>Max hold test</CardTitle>
					<CardDescription>
						Measures your personal best static hold. Do it rested, at least two hours after eating, and not on
						the same day as a table.
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col gap-4">
					<ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm">
						{STEPS_INFO.map((step) => (
							<li key={step}>{step}</li>
						))}
					</ol>
					<DurationInput
						label="Breathe-up"
						value={breatheUp}
						onChange={(seconds) => setPreferences({ breatheUp: seconds })}
						min={30}
						max={600}
						className="w-32"
						hint="Two minutes is usual"
					/>
					<Button
						size="lg"
						className="h-14 text-lg"
						onClick={() => {
							saved.current = false;
							startedBy.current = userId;
							setResult(null);
							runner.start();
						}}
					>
						<Play /> Start breathe-up
					</Button>
				</CardContent>
			</Card>
			{pb && (
				<p className="text-center text-sm text-muted-foreground">
					Current personal best: <strong className="tabular-nums">{formatDuration(pb)}</strong>
				</p>
			)}
		</div>
	);
}
