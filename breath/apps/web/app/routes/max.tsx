import { createFileRoute } from "@tanstack/react-router";
import { MaxPage } from "../pages/max.page";

export const Route = createFileRoute("/max")({
	component: MaxPage,
});
