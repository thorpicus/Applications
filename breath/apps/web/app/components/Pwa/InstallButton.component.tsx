import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@breath/ui/shadcn/ui/sidebar";
import { Link } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { install, isInstalled, useInstallStore } from "@/stores/install.store";

/**
 * Install the app, where the browser offers it; elsewhere (Safari) a link to the guide's steps. Nothing once
 * installed.
 */
export function InstallButton() {
	const offer = useInstallStore((state) => state.offer);
	if (isInstalled()) return null;
	return (
		<SidebarMenu>
			<SidebarMenuItem>
				{offer ? (
					<SidebarMenuButton tooltip="Install app" onClick={() => void install()}>
						<Download />
						<span>Install app</span>
					</SidebarMenuButton>
				) : (
					<SidebarMenuButton tooltip="Install app" asChild>
						<Link to="/guide" hash="install">
							<Download />
							<span>Install app</span>
						</Link>
					</SidebarMenuButton>
				)}
			</SidebarMenuItem>
		</SidebarMenu>
	);
}
