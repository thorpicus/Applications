import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TrendPoint } from "@/lib/history";
import { shortDate } from "@/lib/time";

interface TrendChartProps {
	points: TrendPoint[];
	/** how a value reads, on the axis and in the tooltip */
	format: (value: number) => string;
	/** what the line is, for screen readers and the tooltip */
	label: string;
	/** values are shares (0 to 1): the axis runs from 0% to 100% in quarters */
	share?: boolean;
}

/**
 * One measure over time: a single line in the series colour, no legend (the card's title names it), a
 * tooltip on hover or tap. The history list below is its table view.
 */
export function TrendChart({ points, format, label, share = false }: TrendChartProps) {
	const data = points.map((point) => ({ ...point, day: shortDate(point.at) }));
	return (
		<figure aria-label={`${label} over time`} className="h-48 w-full">
			<ResponsiveContainer width="100%" height="100%">
				<LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
					<CartesianGrid stroke="var(--chart-grid)" vertical={false} />
					<XAxis
						dataKey="day"
						tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
						tickLine={false}
						axisLine={{ stroke: "var(--border)" }}
						minTickGap={24}
					/>
					<YAxis
						tickFormatter={format}
						tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
						tickLine={false}
						axisLine={false}
						width={48}
						domain={share ? [0, 1] : [0, "auto"]}
						ticks={share ? [0, 0.25, 0.5, 0.75, 1] : undefined}
						allowDecimals={share}
					/>
					<Tooltip
						cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 3" }}
						contentStyle={{
							background: "var(--popover)",
							border: "1px solid var(--border)",
							borderRadius: 8,
							color: "var(--popover-foreground)",
							fontSize: 13,
						}}
						labelStyle={{ color: "var(--muted-foreground)" }}
						formatter={(value) => [format(Number(value)), label]}
					/>
					<Line
						type="monotone"
						dataKey="value"
						stroke="var(--chart-1)"
						strokeWidth={2}
						dot={{ r: 4, fill: "var(--chart-1)", stroke: "var(--card)", strokeWidth: 2 }}
						activeDot={{ r: 6, stroke: "var(--card)", strokeWidth: 2 }}
						isAnimationActive={false}
					/>
				</LineChart>
			</ResponsiveContainer>
		</figure>
	);
}
