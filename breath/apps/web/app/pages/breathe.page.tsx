import { Button } from "@breath/ui/shadcn/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@breath/ui/shadcn/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@breath/ui/shadcn/ui/toggle-group";
import { Play, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useWakeLock } from "@/hooks/wake-lock.hooks";
import { type BreathPattern, breathAt, PATTERNS, PHASE_LABEL, patternSummary } from "@/lib/breathing";
import { cue, silence, unlockAudio } from "@/lib/cues";
import { formatCountdown, formatDuration } from "@/lib/time";
import { BreathGuide } from "../components/BreathGuide.component";
import { NumberInput } from "../components/NumberInput.component";

const LENGTHS = [
	{ minutes: 1, label: "1 min" },
	{ minutes: 3, label: "3 min" },
	{ minutes: 5, label: "5 min" },
	{ minutes: 10, label: "10 min" },
	{ minutes: 0, label: "Open" },
];

const CUSTOM: BreathPattern = {
	id: "custom",
	name: "Your own",
	description: "Set each part of the breath yourself, in seconds.",
	inhale: 4,
	holdIn: 2,
	exhale: 6,
	holdOut: 2,
};

/** Paced breathing: a pattern to follow for a while, with a cue at each change. */
export function BreathePage() {
	const [patternId, setPatternId] = useState("relaxed");
	const [custom, setCustom] = useState(CUSTOM);
	const [minutes, setMinutes] = useState(5);
	const [startedAt, setStartedAt] = useState<number | null>(null);
	const [now, setNow] = useState(Date.now());
	const lastPhase = useRef<string | null>(null);
	const pattern = patternId === "custom" ? custom : (PATTERNS.find((p) => p.id === patternId) ?? CUSTOM);
	const running = startedAt !== null;
	const elapsed = running ? now - startedAt : 0;
	const total = minutes * 60 * 1000;
	useWakeLock(running);

	useEffect(() => {
		if (startedAt === null) return;
		const id = setInterval(() => {
			const at = Date.now();
			setNow(at);
			const position = breathAt(pattern, at - startedAt);
			const key = `${position.cycle}:${position.phase}`;
			if (total && at - startedAt >= total) {
				setStartedAt(null);
				cue("done", "Well done");
				return;
			}
			if (lastPhase.current !== key) {
				if (lastPhase.current !== null) {
					cue(position.phase === "inhale" ? "breathe" : "tick", PHASE_LABEL[position.phase]);
				}
				lastPhase.current = key;
			}
		}, 100);
		return () => clearInterval(id);
	}, [startedAt, pattern, total]);

	useEffect(() => silence, []);

	const start = () => {
		unlockAudio();
		lastPhase.current = null;
		cue("breathe", "Breathe in");
		setNow(Date.now());
		setStartedAt(Date.now());
	};

	if (running) {
		return (
			<div className="mx-auto flex w-full max-w-md flex-col items-center gap-6 py-4">
				<p className="text-sm text-muted-foreground">
					{pattern.name} · {patternSummary(pattern)}
				</p>
				<BreathGuide pattern={pattern} elapsed={elapsed} size={260} />
				<p className="timer-figure text-2xl font-semibold">
					{total ? `${formatCountdown(total - elapsed)} left` : formatDuration(elapsed / 1000)}
				</p>
				<Button
					variant="outline"
					size="lg"
					onClick={() => {
						silence();
						setStartedAt(null);
					}}
				>
					<Square /> Stop
				</Button>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-4">
			<p className="text-sm text-muted-foreground">
				Breathe through your nose, gently and quietly. Use it as a warm-up before a table, to wind down after,
				or on rest days.
			</p>
			<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
				{[...PATTERNS, CUSTOM].map((p) => (
					<button
						key={p.id}
						type="button"
						onClick={() => setPatternId(p.id)}
						aria-pressed={patternId === p.id}
						className={`rounded-xl border bg-card p-4 text-left transition-colors hover:border-primary ${
							patternId === p.id ? "border-primary ring-2 ring-primary/30" : "border-border"
						}`}
					>
						<p className="font-semibold">{p.name}</p>
						<p className="text-xs text-muted-foreground tabular-nums">
							{patternSummary(p.id === "custom" ? custom : p)}
						</p>
						<p className="mt-1 text-sm">{p.description}</p>
					</button>
				))}
			</div>

			{patternId === "custom" && (
				<Card>
					<CardHeader>
						<CardTitle>Your pattern</CardTitle>
						<CardDescription>Seconds for each part; 0 leaves a hold out.</CardDescription>
					</CardHeader>
					<CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4">
						<NumberInput
							label="In"
							value={custom.inhale}
							min={1}
							max={30}
							onChange={(inhale) => setCustom({ ...custom, inhale })}
						/>
						<NumberInput
							label="Hold"
							value={custom.holdIn}
							min={0}
							max={30}
							onChange={(holdIn) => setCustom({ ...custom, holdIn })}
						/>
						<NumberInput
							label="Out"
							value={custom.exhale}
							min={1}
							max={30}
							onChange={(exhale) => setCustom({ ...custom, exhale })}
						/>
						<NumberInput
							label="Hold"
							value={custom.holdOut}
							min={0}
							max={30}
							onChange={(holdOut) => setCustom({ ...custom, holdOut })}
						/>
					</CardContent>
				</Card>
			)}

			<div className="flex flex-wrap items-center gap-3">
				<span className="text-sm font-medium" id="length-label">
					How long
				</span>
				<ToggleGroup
					type="single"
					variant="outline"
					value={String(minutes)}
					onValueChange={(value) => value && setMinutes(Number(value))}
					aria-labelledby="length-label"
				>
					{LENGTHS.map((length) => (
						<ToggleGroupItem key={length.minutes} value={String(length.minutes)}>
							{length.label}
						</ToggleGroupItem>
					))}
				</ToggleGroup>
			</div>
			<div>
				<Button size="lg" className="h-14 px-8 text-lg" onClick={start}>
					<Play /> Start
				</Button>
			</div>
		</div>
	);
}
