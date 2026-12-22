// The BOLT (Body Oxygen Level Test), from the Buteyko method: after a normal breath out, how many seconds
// until the first definite urge to breathe. It reflects how sensitive breathing is to carbon dioxide, so it
// rises as CO₂ tolerance improves. Measured at rest, ideally first thing in the morning.

export interface BoltBand {
	min: number;
	label: string;
	advice: string;
}

/** The usual bands, lowest first. 40 seconds is the goal the method sets. */
export const BOLT_BANDS: BoltBand[] = [
	{
		min: 0,
		label: "Very low",
		advice:
			"Breathing is very sensitive to CO₂. Start with gentle reduced breathing and nose breathing before tables.",
	},
	{
		min: 10,
		label: "Low",
		advice: "Room to improve. Nose breathing through the day and short, easy CO₂ tables will help.",
	},
	{ min: 20, label: "Moderate", advice: "A typical score. Regular CO₂ tables should raise it steadily." },
	{ min: 30, label: "Good", advice: "Good CO₂ tolerance. Keep training; 40 seconds is the goal." },
	{ min: 40, label: "Excellent", advice: "The goal reached. Keep it there with regular, relaxed practice." },
];

export function boltBand(seconds: number): BoltBand {
	let band = BOLT_BANDS[0] as BoltBand;
	for (const candidate of BOLT_BANDS) if (seconds >= candidate.min) band = candidate;
	return band;
}
