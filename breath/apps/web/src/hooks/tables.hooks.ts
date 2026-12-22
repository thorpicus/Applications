import { co2Table, o2Table, type Round, type TableKind } from "@/lib/tables";
import { useTraining } from "./users.hooks";

export interface ResolvedTable {
	id: string;
	name: string;
	kind: TableKind;
	rounds: Round[];
}

/**
 * A table by its id: "co2" and "o2" built from the personal best and their settings, else a custom table.
 * Null when it doesn't exist, or it's a CO₂ or O₂ table and no personal best is set.
 */
export function useTable(id: string | undefined): ResolvedTable | null {
	const { pb, co2, o2, custom } = useTraining();
	if (id === "co2") return pb ? { id, name: "CO₂ table", kind: "co2", rounds: co2Table(pb, co2) } : null;
	if (id === "o2") return pb ? { id, name: "O₂ table", kind: "o2", rounds: o2Table(pb, o2) } : null;
	const table = custom.find((t) => t.id === id);
	return table ? { id: table.id, name: table.name, kind: "custom", rounds: table.rounds } : null;
}
