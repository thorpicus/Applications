import { createFileRoute } from "@tanstack/react-router";
import { SessionPage } from "../pages/session.page";

export const Route = createFileRoute("/session")({
	validateSearch: (search: Record<string, unknown>): { table?: string } => ({
		table: typeof search.table === "string" ? search.table : undefined,
	}),
	component: SessionRoute,
});

function SessionRoute() {
	const { table } = Route.useSearch();
	// A new table starts afresh, rather than carrying on the last one's state
	return <SessionPage key={table} tableId={table} />;
}
