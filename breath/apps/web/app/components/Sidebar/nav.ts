import type { LinkProps } from "@tanstack/react-router";
import { LineChart, type LucideIcon, Settings, Timer } from "lucide-react";

interface NavItem {
	title: string;
	url: NonNullable<LinkProps["to"]>;
}

export interface NavGroup {
	icon?: LucideIcon;
	isActive?: boolean;
	items: NavItem[];
	title: string;
}

/** The pages, grouped as the sidebar shows them. */
export const NAV_GROUPS: NavGroup[] = [
	{
		title: "Train",
		icon: Timer,
		items: [
			{ title: "Tables", url: "/" },
			{ title: "Max hold test", url: "/max" },
			{ title: "BOLT score", url: "/bolt" },
			{ title: "Paced breathing", url: "/breathe" },
		],
	},
	{
		title: "Progress",
		icon: LineChart,
		items: [{ title: "History", url: "/history" }],
	},
	{
		title: "Set up",
		icon: Settings,
		items: [
			{ title: "Table builder", url: "/tables" },
			{ title: "Users", url: "/users" },
			{ title: "Settings", url: "/settings" },
			{ title: "Guide & safety", url: "/guide" },
		],
	},
];

/** The page title for a path, for the header. */
export function pageTitle(pathname: string): string {
	if (pathname === "/session") return "Session";
	for (const group of NAV_GROUPS) {
		for (const item of group.items) if (item.url === pathname) return item.title;
	}
	return "Tables";
}
