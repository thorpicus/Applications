import { Separator } from "@breath/ui/shadcn/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@breath/ui/shadcn/ui/sidebar";
import { Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { AppSidebar } from "../components/Sidebar/app-sidebar";
import { pageTitle } from "../components/Sidebar/nav";
import { HeaderUserSwitcher } from "../components/Users/UserSwitcher.component";

/** Open unless it was collapsed last time (the sidebar remembers its state in a cookie). */
function sidebarWasOpen(): boolean {
	return !document.cookie.split("; ").includes("sidebar_state=false");
}

/**
 * The app frame: who's training and the page links in the sidebar (a drawer on phones), the page title in the
 * header.
 */
export function AppLayout() {
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	const title = pageTitle(pathname);
	// The tab and history say which page it is, not just the app
	useEffect(() => {
		document.title = `${title} · Breath tables`;
	}, [title]);

	return (
		<SidebarProvider defaultOpen={sidebarWasOpen()}>
			<AppSidebar />
			<SidebarInset className="min-w-0">
				<header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background/90 px-4 backdrop-blur">
					<SidebarTrigger className="-ml-1" />
					<Separator orientation="vertical" className="mr-2 data-[orientation=vertical]:h-4" />
					<h1 className="flex-1 truncate text-base font-semibold">{title}</h1>
					{/* On phones the sidebar is tucked away: who's training shows here too */}
					<HeaderUserSwitcher className="md:hidden" />
				</header>
				<main className="safe-bottom mx-auto flex w-full max-w-5xl flex-col gap-4 p-4 md:p-6">
					<Outlet />
				</main>
			</SidebarInset>
		</SidebarProvider>
	);
}
