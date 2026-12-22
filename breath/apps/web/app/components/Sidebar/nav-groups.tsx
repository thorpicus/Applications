import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@breath/ui/shadcn/ui/collapsible";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@breath/ui/shadcn/ui/dropdown-menu";
import {
	SidebarGroup,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
	useSidebar,
} from "@breath/ui/shadcn/ui/sidebar";
import { Link, useMatchRoute } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import type { NavGroup } from "./nav";

/** The page links: collapsible groups, or flyout menus when the sidebar is collapsed to icons. */
export function NavMain({ items, counts = {} }: { items: NavGroup[]; counts?: Record<string, number> }) {
	const matchRoute = useMatchRoute();
	const { state } = useSidebar();
	const isCollapsed = state === "collapsed";

	return (
		<SidebarGroup>
			<SidebarMenu>
				{items.map((group) => {
					const MenuButtonTrigger = (
						<SidebarMenuButton tooltip={group.title}>
							{group.icon && <group.icon />}
							<span>{group.title}</span>
							{!isCollapsed && (
								<ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
							)}
						</SidebarMenuButton>
					);

					if (isCollapsed) {
						return (
							<SidebarMenuItem key={group.title}>
								<DropdownMenu>
									<DropdownMenuTrigger asChild>{MenuButtonTrigger}</DropdownMenuTrigger>
									<DropdownMenuContent side="right" align="start" className="w-48 space-y-1">
										{group.items.map((item) => (
											<DropdownMenuItem key={item.title} asChild>
												<Link
													to={item.url}
													activeOptions={{ exact: true, includeSearch: false }}
													activeProps={{ className: "bg-accent text-accent-foreground" }}
													className="w-full text-sm"
												>
													<span>{item.title}</span>
												</Link>
											</DropdownMenuItem>
										))}
									</DropdownMenuContent>
								</DropdownMenu>
							</SidebarMenuItem>
						);
					}

					return (
						<Collapsible
							key={group.title}
							asChild
							defaultOpen={group.isActive ?? true}
							className="group/collapsible"
						>
							<SidebarMenuItem>
								<CollapsibleTrigger asChild>{MenuButtonTrigger}</CollapsibleTrigger>
								<CollapsibleContent>
									<SidebarMenuSub>
										{group.items.map((item) => (
											<SidebarMenuSubItem key={item.title}>
												<SidebarMenuSubButton asChild isActive={Boolean(matchRoute({ to: item.url }))}>
													<Link to={item.url} activeOptions={{ exact: true, includeSearch: false }}>
														<span>{item.title}</span>
														{(counts[item.url] ?? 0) > 0 && (
															<span className="ml-auto rounded-full bg-primary px-1.5 text-xs leading-5 text-primary-foreground">
																{counts[item.url]}
															</span>
														)}
													</Link>
												</SidebarMenuSubButton>
											</SidebarMenuSubItem>
										))}
									</SidebarMenuSub>
								</CollapsibleContent>
							</SidebarMenuItem>
						</Collapsible>
					);
				})}
			</SidebarMenu>
		</SidebarGroup>
	);
}
