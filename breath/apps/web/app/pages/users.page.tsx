import { Button } from "@breath/ui/shadcn/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@breath/ui/shadcn/ui/card";
import { Input } from "@breath/ui/shadcn/ui/input";
import { Label } from "@breath/ui/shadcn/ui/label";
import { Check } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { useCurrentUser, useUsers } from "@/hooks/users.hooks";
import { bestMax, type HistoryEntry, latest } from "@/lib/history";
import { formatDuration, shortDate } from "@/lib/time";
import { nameProblem, nextColour, type User } from "@/lib/users";
import { confirmAction } from "@/stores/confirm.store";
import { useHistoryStore } from "@/stores/history.store";
import { usePreferencesStore } from "@/stores/preferences.store";
import { useSessionStore } from "@/stores/session.store";
import { trainingFor, useTrainingStore } from "@/stores/training.store";
import { addUser, deleteUser } from "@/stores/users.actions";
import { useUsersStore } from "@/stores/users.store";
import { EditingControls } from "../components/Editing/EditingControls.component";
import { UserBadge } from "../components/Users/UserBadge.component";

/**
 * The people who train on this device: add them, rename them, give them a colour, or remove them with their
 * data. There's no login: anyone picks themselves at the top of the sidebar.
 */
export function UsersPage() {
	const users = useUsers();
	const current = useCurrentUser();
	const entries = useHistoryStore((state) => state.entries);
	const byUser = useTrainingStore((state) => state.byUser);
	const setUser = usePreferencesStore((state) => state.setUser);
	const locked = useSessionStore((state) => state.active);
	const [editing, setEditing] = useState<{ id: string; name: string; colour: string | null } | null>(null);

	return (
		<div className="flex flex-col gap-4">
			<Card>
				<CardHeader>
					<CardTitle>Users</CardTitle>
					<CardDescription>
						Each person has their own history, personal best and tables, kept on this device. Pick who's
						training at the top of the sidebar. Their colour is the sidebar's while they're chosen.
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col gap-4">
					<ul className="divide-y divide-border rounded-md border border-border">
						{users.map((u) => {
							const theirs = entries.filter((e) => e.userId === u.id);
							return (
								<li key={u.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
									{editing?.id === u.id ? (
										<EditUser
											user={u}
											users={users}
											editing={editing}
											onChange={setEditing}
											onDone={() => setEditing(null)}
										/>
									) : (
										<>
											<UserBadge user={u} />
											<div className="min-w-0 flex-1">
												<p className="flex items-center gap-2 font-medium">
													{u.name}
													{u.id === current.id && (
														<span className="rounded bg-primary/10 px-1.5 text-xs font-normal text-primary">
															training now
														</span>
													)}
												</p>
												<p className="text-sm text-muted-foreground">
													{summary(theirs, trainingFor(byUser, u.id).pb)}
												</p>
											</div>
											{u.id !== current.id && (
												<Button
													variant="outline"
													size="sm"
													disabled={locked}
													onClick={() => {
														setUser(u.id);
														toast.success(`Training as ${u.name}`);
													}}
												>
													<Check /> Choose
												</Button>
											)}
											<EditingControls
												what={u.name}
												isEditing={false}
												onEdit={() => setEditing({ id: u.id, name: u.name, colour: u.colour })}
											/>
										</>
									)}
								</li>
							);
						})}
					</ul>
					<AddUser users={users} />
				</CardContent>
			</Card>
		</div>
	);
}

/** What a user has done: sessions, their best, when they last trained. */
function summary(entries: HistoryEntry[], pb: number | null): string {
	if (entries.length === 0)
		return pb ? `Personal best ${formatDuration(pb)} · nothing done yet` : "Nothing done yet";
	const tables = entries.filter((e) => e.type === "table").length;
	const best = bestMax(entries);
	const bolt = latest(entries, "bolt");
	const last = entries.reduce((a, b) => (a.at > b.at ? a : b));
	return [
		`${tables} table${tables === 1 ? "" : "s"}`,
		pb ? `personal best ${formatDuration(pb)}` : best ? `best hold ${formatDuration(best.seconds)}` : null,
		bolt ? `BOLT ${bolt.seconds}s` : null,
		`last trained ${shortDate(last.at)}`,
	]
		.filter(Boolean)
		.join(" · ");
}

function ColourField({
	id,
	colour,
	onChange,
	label,
}: {
	id: string;
	colour: string | null;
	onChange: (colour: string | null) => void;
	label: string;
}) {
	return (
		<div className="flex items-center gap-2">
			<label htmlFor={id} className="sr-only">
				{label}
			</label>
			<input
				id={id}
				type="color"
				className="h-9 w-11 cursor-pointer rounded border border-input bg-transparent p-0.5"
				value={colour ?? "#5b6770"}
				onChange={(e) => onChange(e.target.value)}
				title="The sidebar's colour while they're training"
			/>
			{colour && (
				<button
					type="button"
					className="text-xs text-muted-foreground underline-offset-2 hover:underline"
					onClick={() => onChange(null)}
				>
					No colour
				</button>
			)}
		</div>
	);
}

function EditUser({
	user,
	users,
	editing,
	onChange,
	onDone,
}: {
	user: User;
	users: User[];
	editing: { id: string; name: string; colour: string | null };
	onChange: (editing: { id: string; name: string; colour: string | null }) => void;
	onDone: () => void;
}) {
	const update = useUsersStore((state) => state.update);
	const locked = useSessionStore((state) => state.active);
	const problem = nameProblem(editing.name, users, user.id);
	const changed = editing.name.trim() !== user.name || editing.colour !== user.colour;
	const formId = `user-${user.id}`;

	const save = (e: FormEvent) => {
		e.preventDefault();
		if (problem) return;
		update(user.id, { name: editing.name, colour: editing.colour });
		onDone();
	};
	const remove = async () => {
		const ok = await confirmAction({
			title: `Remove ${user.name}?`,
			message:
				"Their history, personal best and tables are deleted from this device with them. Back up first (Settings) to keep them.",
			confirmText: "Remove",
		});
		if (!ok) return;
		deleteUser(user.id);
		toast.success(`Removed ${user.name}`);
		onDone();
	};

	return (
		<form id={formId} className="flex flex-1 flex-wrap items-start gap-2" onSubmit={save}>
			<UserBadge user={{ name: editing.name || user.name, colour: editing.colour }} />
			<div className="min-w-40 flex-1">
				<Input
					aria-label={`New name for ${user.name}`}
					aria-invalid={Boolean(problem) || undefined}
					value={editing.name}
					onChange={(e) => onChange({ ...editing, name: e.target.value })}
				/>
				{problem && <p className="mt-1 text-xs text-destructive">{problem}</p>}
			</div>
			<ColourField
				id={`${formId}-colour`}
				label={`${user.name}'s colour`}
				colour={editing.colour}
				onChange={(colour) => onChange({ ...editing, colour })}
			/>
			<EditingControls
				what={user.name}
				formId={formId}
				isEditing
				isDirty={changed && !problem}
				onCancel={onDone}
				// The last user stays (there must be one), and no one is removed mid-session
				onDelete={users.length > 1 && !locked ? remove : undefined}
			/>
		</form>
	);
}

function AddUser({ users }: { users: User[] }) {
	const setUser = usePreferencesStore((state) => state.setUser);
	const locked = useSessionStore((state) => state.active);
	const [name, setName] = useState("");
	const [colour, setColour] = useState<string | null>(() => nextColour(users));
	const [touched, setTouched] = useState(false);
	const problem = nameProblem(name, users);

	const add = (e: FormEvent, choose: boolean) => {
		e.preventDefault();
		setTouched(true);
		if (problem) return;
		const user = addUser(name, colour);
		if (choose && !locked) setUser(user.id);
		toast.success(choose && !locked ? `Added ${user.name}, now training` : `Added ${user.name}`);
		setName("");
		setTouched(false);
		setColour(nextColour([...users, user]));
	};

	return (
		<form className="flex flex-wrap items-end gap-2" onSubmit={(e) => add(e, false)}>
			<div className="flex min-w-48 flex-1 flex-col gap-1 sm:max-w-xs">
				<Label htmlFor="new-user">Add a user</Label>
				<Input
					id="new-user"
					placeholder="Name"
					value={name}
					aria-invalid={(touched && Boolean(problem)) || undefined}
					onChange={(e) => setName(e.target.value)}
				/>
			</div>
			<ColourField id="new-user-colour" label="Their colour" colour={colour} onChange={setColour} />
			<Button type="submit" disabled={!name.trim()}>
				Add
			</Button>
			<Button type="button" variant="outline" disabled={!name.trim() || locked} onClick={(e) => add(e, true)}>
				Add and choose
			</Button>
			{touched && problem && <p className="w-full text-xs text-destructive">{problem}</p>}
		</form>
	);
}
