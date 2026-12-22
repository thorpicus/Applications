import type { HoldResult } from "@/lib/session";
import type { Round } from "@/lib/tables";
import { formatDuration } from "@/lib/time";

interface RoundsTableProps {
	rounds: Round[];
	/** the results so far, by round, while or after running */
	results?: HoldResult[];
	/** the round under way */
	current?: number;
	/** rounds whose hold is too long for the personal best */
	flagged?: number[];
}

/** A table's rounds: the rest and the hold, and once done, how long was held and the first contraction. */
export function RoundsTable({ rounds, results, current, flagged = [] }: RoundsTableProps) {
	const showResults = results !== undefined;
	return (
		<table className="w-full text-sm">
			<thead>
				<tr className="border-b border-border text-left text-muted-foreground">
					<th className="py-1.5 pr-2 font-medium">Round</th>
					<th className="py-1.5 pr-2 font-medium">Breathe</th>
					<th className="py-1.5 pr-2 font-medium">Hold</th>
					{showResults && <th className="py-1.5 pr-2 font-medium">Held</th>}
					{showResults && <th className="py-1.5 font-medium">1st contraction</th>}
				</tr>
			</thead>
			<tbody className="tabular-nums">
				{rounds.map((round, i) => {
					const result = results?.find((r) => r.round === i);
					const first = result?.contractions[0];
					return (
						<tr
							key={i}
							className={`border-b border-border/60 ${i === current ? "bg-primary/10 font-semibold" : ""}`}
							aria-current={i === current ? "step" : undefined}
						>
							<td className="py-1.5 pr-2">{i + 1}</td>
							<td className="py-1.5 pr-2">{formatDuration(round.rest)}</td>
							<td className={`py-1.5 pr-2 ${flagged.includes(i) ? "text-destructive" : ""}`}>
								{formatDuration(round.hold)}
								{flagged.includes(i) && <span className="sr-only"> (longer than 80% of your best)</span>}
							</td>
							{showResults && (
								<td className="py-1.5 pr-2">
									{result?.held != null ? (
										<>
											{formatDuration(result.held / 1000)}
											{result.early && (
												<span className="ml-1 text-xs text-muted-foreground">ended early</span>
											)}
										</>
									) : (
										"–"
									)}
								</td>
							)}
							{showResults && (
								<td className="py-1.5">
									{first !== undefined ? (
										<>
											{formatDuration(first / 1000)}
											{result && result.contractions.length > 1 && (
												<span className="ml-1 text-xs text-muted-foreground">
													({result.contractions.length} in all)
												</span>
											)}
										</>
									) : result?.held != null ? (
										"none"
									) : (
										"–"
									)}
								</td>
							)}
						</tr>
					);
				})}
			</tbody>
		</table>
	);
}
