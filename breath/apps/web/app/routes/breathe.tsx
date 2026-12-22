import { createFileRoute } from "@tanstack/react-router";
import { BreathePage } from "../pages/breathe.page";

export const Route = createFileRoute("/breathe")({
	component: BreathePage,
});
