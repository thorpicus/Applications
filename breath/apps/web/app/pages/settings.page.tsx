import { Button } from "@breath/ui/shadcn/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@breath/ui/shadcn/ui/card";
import { Checkbox } from "@breath/ui/shadcn/ui/checkbox";
import { Label } from "@breath/ui/shadcn/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@breath/ui/shadcn/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@breath/ui/shadcn/ui/toggle-group";
import { Download, Upload, Volume2 } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";
import { useCurrentUser, useHistory, useUsers } from "@/hooks/users.hooks";
import { makeBackup, readBackup } from "@/lib/backup";
import { PATTERNS } from "@/lib/breathing";
import { cue, unlockAudio } from "@/lib/cues";
import { localDay } from "@/lib/time";
import { confirmAction } from "@/stores/confirm.store";
import { useHistoryStore } from "@/stores/history.store";
import { type UserTheme, usePreferencesStore } from "@/stores/preferences.store";
import { useTrainingStore } from "@/stores/training.store";
import { restoreBackup } from "@/stores/users.actions";
import { DurationInput } from "../components/DurationInput.component";

const CUES = [
	{ key: "sound", label: "Tones", hint: "A tone as each step starts, and a tick in the last seconds" },
	{ key: "voice", label: "Spoken cues", hint: "“Hold”, “Breathe”, the round, and the countdown" },
	{ key: "vibrate", label: "Vibration", hint: "On phones that support it (not iPhone)" },
	{ key: "keepAwake", label: "Keep the screen on", hint: "Through a session, so the timer stays in view" },
] as const;

/** Cues, the look, and the data kept on this device (back it up, restore it, or clear it). */
export function SettingsPage() {
	const preferences = usePreferencesStore();
	const user = useCurrentUser();
	const users = useUsers();
	const { entries, userId } = useHistory();
	const fileInput = useRef<HTMLInputElement>(null);

	/** Everyone's data on this device, as one file. */
	const exportData = () => {
		const backup = makeBackup(users, useHistoryStore.getState().entries, useTrainingStore.getState().byUser);
		const url = URL.createObjectURL(
			new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }),
		);
		const link = document.createElement("a");
		link.href = url;
		link.download = `breath-tables-${localDay()}.json`;
		link.click();
		URL.revokeObjectURL(url);
	};

	const importData = async (file: File) => {
		try {
			const restore = readBackup(JSON.parse(await file.text()));
			if (!restore) {
				toast.error("That file isn't a Breath tables backup");
				return;
			}
			const ok = await confirmAction({
				title: "Restore this backup?",
				message:
					restore.kind === "everyone"
						? `It replaces every user on this device (${users.length}) and their data with the backup's ${restore.users.length} users: ${restore.users.map((u) => u.name).join(", ")}.`
						: `It's from before there were users: it replaces ${user.name}'s history (${entries.length} entries) with its ${restore.history.length}${restore.training ? ", and their tables and personal best with its" : ""}.`,
				confirmText: "Restore",
			});
			if (!ok) return;
			restoreBackup(restore, userId);
			toast.success("Backup restored");
		} catch {
			toast.error("Couldn't read that file");
		}
	};

	return (
		<div className="grid gap-4 lg:grid-cols-2">
			<Card>
				<CardHeader>
					<CardTitle>Cues</CardTitle>
					<CardDescription>So you can follow a session with your eyes closed.</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col gap-4">
					{CUES.map((item) => (
						<div key={item.key} className="flex items-start gap-3">
							<Checkbox
								id={`cue-${item.key}`}
								checked={preferences[item.key]}
								onCheckedChange={(checked) => preferences.set({ [item.key]: checked === true })}
							/>
							<div className="grid gap-0.5">
								<Label htmlFor={`cue-${item.key}`}>{item.label}</Label>
								<p className="text-xs text-muted-foreground">{item.hint}</p>
							</div>
						</div>
					))}
					<div>
						<Button
							variant="outline"
							size="sm"
							onClick={() => {
								unlockAudio();
								cue("hold", "Hold");
							}}
						>
							<Volume2 /> Try them
						</Button>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Sessions</CardTitle>
				</CardHeader>
				<CardContent className="flex flex-col gap-4">
					<div>
						<Label htmlFor="rest-guide" className="mb-1">
							Breathing guide in a table's rests
						</Label>
						<Select
							value={preferences.restGuide}
							onValueChange={(restGuide) => preferences.set({ restGuide })}
						>
							<SelectTrigger id="rest-guide" className="w-64">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="none">None</SelectItem>
								{PATTERNS.map((pattern) => (
									<SelectItem key={pattern.id} value={pattern.id}>
										{pattern.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<DurationInput
						label="Max hold test breathe-up"
						value={preferences.breatheUp}
						onChange={(breatheUp) => preferences.set({ breatheUp })}
						min={30}
						max={600}
						className="w-32"
					/>
					<div>
						<p className="mb-1 text-sm font-medium" id="theme-label">
							Theme
						</p>
						<ToggleGroup
							type="single"
							variant="outline"
							value={preferences.theme}
							onValueChange={(theme) => theme && preferences.setTheme(theme as UserTheme)}
							aria-labelledby="theme-label"
						>
							<ToggleGroupItem value="system">System</ToggleGroupItem>
							<ToggleGroupItem value="light">Light</ToggleGroupItem>
							<ToggleGroupItem value="dark">Dark</ToggleGroupItem>
						</ToggleGroup>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Your data</CardTitle>
					<CardDescription>
						Everything is kept on this device only, in this browser (or the installed app). A backup holds
						every user's data: use it to move to another device, or before clearing your browser's data.
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-wrap gap-2">
					<Button variant="outline" onClick={exportData}>
						<Download /> Back up
					</Button>
					<Button variant="outline" onClick={() => fileInput.current?.click()}>
						<Upload /> Restore
					</Button>
					<input
						ref={fileInput}
						type="file"
						accept="application/json,.json"
						className="hidden"
						onChange={(event) => {
							const file = event.target.files?.[0];
							if (file) void importData(file);
							event.target.value = "";
						}}
					/>
					<Button
						variant="ghost"
						className="text-destructive"
						onClick={async () => {
							const ok = await confirmAction({
								title: `Clear ${user.name}'s history?`,
								message: `Every table, max hold and BOLT score of ${user.name}'s is deleted from this device. Their tables and personal best stay, and so do other users'.`,
								confirmText: "Clear history",
							});
							if (ok) useHistoryStore.getState().replaceUser(userId, []);
						}}
					>
						Clear {user.name}'s history
					</Button>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Safety notice</CardTitle>
				</CardHeader>
				<CardContent>
					<Button variant="outline" onClick={() => preferences.set({ safetyAccepted: false })}>
						Show it again
					</Button>
				</CardContent>
			</Card>
		</div>
	);
}
