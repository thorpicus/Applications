import { initials, textOn } from "@/lib/user-colour";
import type { User } from "@/lib/users";

/** A user's initials in their colour (or the sidebar's own when they have none). */
export function UserBadge({
	user,
	className = "",
}: {
	user: Pick<User, "name" | "colour">;
	className?: string;
}) {
	return (
		<span
			className={`flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
				user.colour ? "" : "bg-sidebar-accent text-sidebar-accent-foreground"
			} ${className}`}
			style={user.colour ? { background: user.colour, color: textOn(user.colour) } : undefined}
			aria-hidden="true"
		>
			{initials(user.name)}
		</span>
	);
}
