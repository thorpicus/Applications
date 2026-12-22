import { createRootRoute } from "@tanstack/react-router";
import { AppLayout } from "../pages/layout.page";

export const Route = createRootRoute({
	component: AppLayout,
});
