import { Button } from "@breath/ui/shadcn/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@breath/ui/shadcn/ui/card";
import { Link } from "@tanstack/react-router";
import { Timer } from "lucide-react";
import { useTraining } from "@/hooks/users.hooks";
import { formatDuration } from "@/lib/time";
import { DurationInput } from "./DurationInput.component";

/** The personal best the tables are built from: typed in, or measured with the max hold test. */
export function PbCard() {
	const { pb, setPb } = useTraining();
	return (
		<Card>
			<CardHeader>
				<CardTitle>Personal best</CardTitle>
				<CardDescription>
					Your longest relaxed static hold, on dry land. The CO₂ and O₂ tables are worked out from it. Test it
					again every two weeks or so, as it grows.
				</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-wrap items-end gap-4">
				<div>
					<p className="text-sm text-muted-foreground">Current</p>
					<p className="text-3xl font-bold tabular-nums">{pb ? formatDuration(pb) : "–"}</p>
				</div>
				<DurationInput
					label="Set it"
					value={pb}
					onChange={(seconds) => setPb(seconds)}
					min={10}
					max={900}
					className="w-28"
				/>
				<Button asChild variant="outline">
					<Link to="/max">
						<Timer /> Test it now
					</Link>
				</Button>
			</CardContent>
		</Card>
	);
}
