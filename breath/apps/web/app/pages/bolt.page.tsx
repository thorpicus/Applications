import { Button } from "@breath/ui/shadcn/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@breath/ui/shadcn/ui/card";
import { Play, Square } from "lucide-react";
import { useEffect, useState } from "react";
import { useHistory } from "@/hooks/users.hooks";
import { useWakeLock } from "@/hooks/wake-lock.hooks";
import { BOLT_BANDS, boltBand } from "@/lib/bolt";
import { cue, unlockAudio } from "@/lib/cues";
import { type BoltEntry, newId, sortEntries } from "@/lib/history";
import { formatStopwatch, shortDate } from "@/lib/time";
import { TimerRing } from "../components/TimerRing.component";

const HOW_TO = [
	"Sit still and breathe normally through your nose for a minute or two.",
	"After a normal, relaxed breath out (not a big one), pinch your nose and tap Start.",
	"Tap Stop at the first definite urge to breathe: a swallow, a twitch of the diaphragm, an urge to breathe in. Not as long as you can.",
	"Your first breath afterwards should be calm. If you had to gasp, you held too long: test again later.",
];

/** The BOLT score: seconds after a normal breath out until the first definite urge to breathe. */
export function BoltPage() {
	const [startedAt, setStartedAt] = useState<number | null>(null);
	const [now, setNow] = useState(Date.now());
	const [result, setResult] = useState<number | null>(null);
	const { userId, entries, add, remove } = useHistory();
	const running = startedAt !== null;
	useWakeLock(running);

	useEffect(() => {
		if (!running) return;
		const id = setInterval(() => setNow(Date.now()), 100);
		return () => clearInterval(id);
	}, [running]);

	const start = () => {
		unlockAudio();
		cue("tick");
		setResult(null);
		setStartedAt(Date.now());
		setNow(Date.now());
	};
	const finish = () => {
		if (startedAt === null) return;
		const seconds = Math.round((Date.now() - startedAt) / 1000);
		setStartedAt(null);
		cue("breathe");
		setResult(seconds);
		if (seconds > 0) add({ type: "bolt", id: newId(), at: new Date().toISOString(), userId, seconds });
	};

	const recent = sortEntries(entries)
		.filter((entry): entry is BoltEntry => entry.type === "bolt")
		.slice(0, 6);
	const band = result !== null ? boltBand(result) : null;

	return (
		<div className="grid gap-4 md:grid-cols-2">
			<Card>
				<CardHeader>
					<CardTitle>Measure your BOLT score</CardTitle>
					<CardDescription>
						The Body Oxygen Level Test shows how sensitive your breathing is to CO₂. Best first thing in the
						morning, before eating. It rises as tolerance grows.
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col gap-4">
					<ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm">
						{HOW_TO.map((step) => (
							<li key={step}>{step}</li>
						))}
					</ol>
					<TimerRing progress={null} color={running ? "var(--hold)" : "var(--breathe)"} size={220}>
						<span className="timer-figure text-5xl font-bold">
							{running ? formatStopwatch(now - startedAt) : result !== null ? `${result}s` : "0.0"}
						</span>
						{band && <span className="text-sm font-semibold">{band.label}</span>}
					</TimerRing>
					{running ? (
						<Button size="lg" className="h-16 text-lg" onClick={finish}>
							<Square /> Stop: first urge to breathe
						</Button>
					) : (
						<Button size="lg" className="h-16 text-lg" onClick={start}>
							<Play /> Start (after a normal breath out)
						</Button>
					)}
					{band && <p className="text-sm">{band.advice}</p>}
				</CardContent>
			</Card>

			<div className="flex flex-col gap-4">
				<Card>
					<CardHeader>
						<CardTitle>What the score means</CardTitle>
					</CardHeader>
					<CardContent>
						<table className="w-full text-sm">
							<tbody>
								{BOLT_BANDS.map((b, i) => {
									const next = BOLT_BANDS[i + 1];
									return (
										<tr
											key={b.label}
											className={`border-b border-border/60 ${band?.label === b.label ? "font-semibold" : ""}`}
										>
											<td className="py-1.5 pr-3 tabular-nums whitespace-nowrap">
												{next ? `${b.min}–${next.min - 1}s` : `${b.min}s +`}
											</td>
											<td className="py-1.5">{b.label}</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</CardContent>
				</Card>
				{recent.length > 0 && (
					<Card>
						<CardHeader>
							<CardTitle>Recent scores</CardTitle>
						</CardHeader>
						<CardContent>
							<ul className="flex flex-col divide-y divide-border text-sm">
								{recent.map((entry) => (
									<li key={entry.id} className="flex items-center justify-between gap-2 py-1.5">
										<span>{shortDate(entry.at)}</span>
										<span className="tabular-nums font-semibold">{entry.seconds}s</span>
										<span className="text-muted-foreground">{boltBand(entry.seconds).label}</span>
										<Button
											variant="ghost"
											size="sm"
											onClick={() => remove(entry.id)}
											aria-label="Delete this score"
										>
											×
										</Button>
									</li>
								))}
							</ul>
						</CardContent>
					</Card>
				)}
			</div>
		</div>
	);
}
