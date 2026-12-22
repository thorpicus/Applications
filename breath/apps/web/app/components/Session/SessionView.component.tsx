import { Button } from "@breath/ui/shadcn/ui/button";
import { Pause, Play, Square, Waves, Wind } from "lucide-react";
import { useEffect } from "react";
import type { SessionRunner } from "@/hooks/session.hooks";
import type { BreathPattern } from "@/lib/breathing";
import { currentStep, elapsedInStep, remainingInStep } from "@/lib/session";
import type { Round } from "@/lib/tables";
import { formatCountdown, formatDuration, formatStopwatch } from "@/lib/time";
import { confirmAction } from "@/stores/confirm.store";
import { BreathGuide } from "../BreathGuide.component";
import { RoundsTable } from "../RoundsTable.component";
import { TimerRing } from "../TimerRing.component";

interface SessionViewProps {
	runner: SessionRunner;
	/** the table's rounds, listed under the timer; none for the max hold test */
	rounds?: Round[];
	/** the pattern to follow while breathing, if any */
	guide?: BreathPattern;
}

/**
 * A session under way: the step's time in a ring, what comes next, and the controls. Tap Contraction (or
 * press the space bar) at each contraction in a hold.
 */
export function SessionView({ runner, rounds, guide }: SessionViewProps) {
	const { state, now } = runner;
	const step = state ? currentStep(state) : null;

	// Space marks a contraction; P pauses and resumes
	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select")) return;
			if (event.code === "Space" && step?.kind === "hold") {
				event.preventDefault();
				runner.contraction();
			} else if (event.key === "p") {
				if (state?.pausedAt === null) runner.pause();
				else runner.resume();
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [runner, step?.kind, state?.pausedAt]);

	if (!state || !step) return null;

	const elapsed = elapsedInStep(state, now);
	const remaining = remainingInStep(state, now);
	const open = !Number.isFinite(step.duration);
	const isHold = step.kind === "hold";
	const paused = state.pausedAt !== null;
	const color = isHold ? "var(--hold)" : "var(--breathe)";
	const hold = state.holds.find((h) => h.round === step.round);
	const totalRounds = state.holds.length;
	const nextStep = state.steps[state.index + 1];

	const confirmStop = async () => {
		runner.pause();
		const ok = await confirmAction({
			title: "Stop the session?",
			message: "What you've done so far is saved to your history.",
			confirmText: "Stop",
		});
		if (ok) runner.stop();
		else runner.resume();
	};

	return (
		<div className="mx-auto flex w-full max-w-md flex-col gap-5">
			<div className="flex items-center justify-between">
				<p className="text-sm text-muted-foreground">
					{rounds ? `Round ${step.round + 1} of ${totalRounds}` : isHold ? "Max hold" : "Breathe-up"}
				</p>
				<Button variant="ghost" size="sm" onClick={() => void confirmStop()}>
					<Square /> Stop
				</Button>
			</div>

			<TimerRing progress={open ? null : elapsed / step.duration} color={color}>
				<span className="flex items-center gap-1.5 text-lg font-semibold" style={{ color }}>
					{isHold ? <Waves className="size-5" /> : <Wind className="size-5" />}
					{isHold ? "Hold" : "Breathe"}
				</span>
				<span className="timer-figure text-6xl font-bold" aria-hidden="true">
					{open ? formatStopwatch(elapsed) : formatCountdown(remaining)}
				</span>
				{isHold && (
					<span className="text-sm text-muted-foreground">
						{hold?.contractions.length
							? `${hold.contractions.length} contraction${hold.contractions.length === 1 ? "" : "s"}`
							: "No contractions yet"}
					</span>
				)}
				{!isHold && nextStep && (
					<span className="text-sm text-muted-foreground">
						Next: hold{" "}
						{Number.isFinite(nextStep.duration)
							? formatDuration(nextStep.duration / 1000)
							: "as long as you can"}
					</span>
				)}
				{paused && <span className="text-sm font-semibold text-warning">Paused</span>}
			</TimerRing>
			{/* Screen readers hear the step change, not every tenth of a second */}
			<p className="sr-only" aria-live="assertive">
				{isHold ? "Hold" : "Breathe"}
			</p>

			{!isHold && guide && !paused && (
				<div className="flex justify-center">
					<BreathGuide pattern={guide} elapsed={elapsed} size={120} showCount={false} />
				</div>
			)}

			<div className="flex flex-col gap-2">
				{isHold ? (
					<>
						<Button
							size="lg"
							className="h-20 text-lg text-white dark:text-background"
							style={{ backgroundColor: "var(--hold)" }}
							onClick={runner.contraction}
							disabled={paused}
						>
							Contraction
						</Button>
						<Button size="lg" variant="outline" onClick={runner.endStep}>
							{open ? "Breathe – stop the clock" : "Breathe now (end the hold)"}
						</Button>
					</>
				) : (
					<Button size="lg" variant="outline" onClick={runner.endStep}>
						Start the hold now
					</Button>
				)}
				<Button variant="ghost" onClick={paused ? runner.resume : runner.pause}>
					{paused ? (
						<>
							<Play /> Resume
						</>
					) : (
						<>
							<Pause /> Pause
						</>
					)}
				</Button>
			</div>

			{rounds && (
				<div className="rounded-xl border border-border bg-card p-3">
					<RoundsTable rounds={rounds} results={state.holds} current={step.round} />
				</div>
			)}
		</div>
	);
}
