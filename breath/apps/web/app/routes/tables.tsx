import { createFileRoute } from "@tanstack/react-router";
import { TablesPage } from "../pages/tables.page";

export const Route = createFileRoute("/tables")({
	component: TablesPage,
});
