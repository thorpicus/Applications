import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarHeader,
	SidebarRail,
} from "@breath/ui/shadcn/ui/sidebar";
import type * as React from "react";
import { InstallButton } from "../Pwa/InstallButton.component";
import { UserSwitcher } from "../Users/UserSwitcher.component";
import { NAV_GROUPS } from "./nav";
import { NavMain } from "./nav-groups";

export function AppSidebar(props: React.ComponentProps<typeof Sidebar>) {
	return (
		<Sidebar collapsible="icon" {...props}>
			<SidebarHeader>
				<UserSwitcher />
			</SidebarHeader>
			<SidebarContent>
				<NavMain items={NAV_GROUPS} />
			</SidebarContent>
			<SidebarFooter>
				<InstallButton />
			</SidebarFooter>
			<SidebarRail />
		</Sidebar>
	);
}
