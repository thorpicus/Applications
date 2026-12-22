import { TriangleAlert } from "lucide-react";

const SAFETY_RULES = [
	"Never train in or near water, in the bath, or while driving or doing anything where blacking out could hurt you.",
	"Sit or lie down somewhere safe for every session.",
	"Never hyperventilate (fast, deep breathing) before a hold: it hides the warning signs and makes a blackout more likely.",
	"Stop if you feel dizzy, see tunnel vision, tingle, or feel unwell. Light-headedness is a sign to rest.",
	"Talk to a doctor first if you are pregnant, have a heart or lung condition, high blood pressure, epilepsy, or are unsure.",
	"Do no more than one table a day, and not a CO₂ and an O₂ table on the same day.",
];

/** The safety rules, as a list: shown before the first session and in the guide. */
export function SafetyRules() {
	return (
		<ul className="flex flex-col gap-2 text-sm">
			{SAFETY_RULES.map((rule) => (
				<li key={rule} className="flex gap-2">
					<TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
					<span>{rule}</span>
				</li>
			))}
		</ul>
	);
}
