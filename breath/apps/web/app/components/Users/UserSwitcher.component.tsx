import { Popover, PopoverContent, PopoverTrigger } from "@breath/ui/shadcn/ui/popover";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@breath/ui/shadcn/ui/sidebar";
import { Link } from "@tanstack/react-router";
import { Check, ChevronsUpDown } from "lucide-react";
import { useEffect, useState } from "react";
import { useCurrentUser, useUsers } from "@/hooks/users.hooks";
import { SIDEBAR_VARS, sidebarColours } from "@/lib/user-colour";
import type { User } from "@/lib/users";
import { usePreferencesStore } from "@/stores/preferences.store";
import { useSessionStore } from "@/stores/session.store";
import { UserBadge } from "./UserBadge.component";

// Who is training, chosen at the top of the sidebar as in the Accounts app, but one person at a time: there's no
// login, just pick yourself. Kept between visits. The sidebar takes the user's colour (set on the Users page),
// its text inverted to read on it. Locked while a session runs.

/** Puts the user's colour on the sidebar (on the document, so the mobile sidebar has it too). */
function useSidebarColour(user: User) {
	const colour = user.colour;
	useEffect(() => {
		const root = document.documentElement.style;
		const vars = colour ? sidebarColours(colour) : null;
		for (const v of SIDEBAR_VARS) root.removeProperty(v);
		if (vars) for (const [k, v] of Object.entries(vars)) root.setProperty(k, v);
		return () => {
			for (const v of SIDEBAR_VARS) root.removeProperty(v);
		};
	}, [colour]);
}

/** The list of users to choose from, with a link to manage them. */
function UserChoices({ onChosen }: { onChosen: () => void }) {
	const users = useUsers();
	const current = useCurrentUser();
	const setUser = usePreferencesStore((state) => state.setUser);
	return (
		<>
			<p className="mb-2 text-xs text-muted-foreground">Who's training?</p>
			<ul className="flex flex-col gap-0.5">
				{users.map((u) => {
					const chosen = u.id === current.id;
					return (
						<li key={u.id}>
							<button
								type="button"
								aria-pressed={chosen}
								className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-sm hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
								onClick={() => {
									setUser(u.id);
									onChosen();
								}}
							>
								<UserBadge user={u} className="size-6 rounded-md text-[10px]" />
								<span className="flex-1 truncate">{u.name}</span>
								{chosen && <Check className="size-4" aria-hidden="true" />}
							</button>
						</li>
					);
				})}
			</ul>
			<div className="mt-3 text-right text-xs">
				<Link
					to="/users"
					onClick={onChosen}
					className="text-muted-foreground underline-offset-2 hover:underline"
				>
					Add or change users
				</Link>
			</div>
		</>
	);
}

/** The switcher in the sidebar's header: the user's badge and name, opening the list. */
export function UserSwitcher() {
	const user = useCurrentUser();
	const users = useUsers();
	const locked = useSessionStore((state) => state.active);
	const [open, setOpen] = useState(false);
	useSidebarColour(user);
	const sub = locked ? "Session under way" : users.length > 1 ? "Change user" : "Add users on the Users page";

	return (
		<SidebarMenu>
			<SidebarMenuItem>
				<Popover open={open && !locked} onOpenChange={setOpen}>
					<PopoverTrigger asChild>
						<SidebarMenuButton
							size="lg"
							tooltip={`Training: ${user.name}`}
							aria-label={`Training: ${user.name}.${locked ? " Can't change during a session" : " Change"}`}
							aria-disabled={locked || undefined}
							className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
						>
							<UserBadge user={user} className="ring-1 ring-sidebar-foreground/30" />
							<span className="grid flex-1 text-left text-sm leading-tight">
								<span className="truncate font-semibold">{user.name}</span>
								<span className="truncate text-xs text-sidebar-foreground/70">{sub}</span>
							</span>
							{!locked && <ChevronsUpDown className="ml-auto size-4 opacity-70" aria-hidden="true" />}
						</SidebarMenuButton>
					</PopoverTrigger>
					<PopoverContent align="start" side="bottom" collisionPadding={16} className="w-64">
						<UserChoices onChosen={() => setOpen(false)} />
					</PopoverContent>
				</Popover>
			</SidebarMenuItem>
		</SidebarMenu>
	);
}

/**
 * The same choice in the page header, on phones, where the sidebar is tucked away: just the badge, so it's always
 * plain whose session it will be.
 */
export function HeaderUserSwitcher({ className = "" }: { className?: string }) {
	const user = useCurrentUser();
	const locked = useSessionStore((state) => state.active);
	const [open, setOpen] = useState(false);
	return (
		<Popover open={open && !locked} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<button
					type="button"
					className={`rounded-lg focus-visible:outline-2 focus-visible:outline-ring ${className}`}
					aria-label={`Training: ${user.name}.${locked ? " Can't change during a session" : " Change"}`}
					aria-disabled={locked || undefined}
				>
					<UserBadge user={user} />
				</button>
			</PopoverTrigger>
			<PopoverContent align="end" side="bottom" collisionPadding={16} className="w-64">
				<UserChoices onChosen={() => setOpen(false)} />
			</PopoverContent>
		</Popover>
	);
}
