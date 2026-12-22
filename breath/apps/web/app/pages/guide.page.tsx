import { Card, CardContent, CardHeader, CardTitle } from "@breath/ui/shadcn/ui/card";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SafetyRules } from "../components/Safety/SafetyRules.component";

const WEEK = [
	{ day: "Every morning", what: "BOLT score, before eating" },
	{ day: "Monday", what: "CO₂ table" },
	{ day: "Tuesday", what: "Paced or reduced breathing, 5–10 minutes" },
	{ day: "Wednesday", what: "O₂ table" },
	{ day: "Thursday", what: "Rest, or paced breathing" },
	{ day: "Friday", what: "CO₂ table" },
	{ day: "Weekend", what: "Rest. Every other week: a max hold test, to update your personal best" },
];

/** How to train with the tables, and how to stay safe. */
export function GuidePage() {
	return (
		<div className="grid gap-4 lg:grid-cols-2">
			<Section title="Safety first">
				<SafetyRules />
			</Section>

			<Section title="Getting started">
				<ol className="flex list-decimal flex-col gap-1.5 pl-5">
					<li>
						Measure your{" "}
						<Link to="/bolt" className="underline">
							BOLT score
						</Link>
						: a baseline for CO₂ tolerance at rest.
					</li>
					<li>
						Do a{" "}
						<Link to="/max" className="underline">
							max hold test
						</Link>{" "}
						to find your personal best. Every table is built from it.
					</li>
					<li>
						Start with the{" "}
						<Link to="/" className="underline">
							CO₂ table
						</Link>
						. It should feel hard by the last rounds, but never desperate. If you can't finish, make the holds
						shorter on the{" "}
						<Link to="/tables" className="underline">
							Table builder
						</Link>
						.
					</li>
					<li>
						Tap Contraction each time your diaphragm spasms. Watch the first one come later, week by week.
					</li>
				</ol>
			</Section>

			<Section title="CO₂ and O₂ tables">
				<p>
					<strong>CO₂ tables</strong> keep the hold the same (about half your best) and shorten the rest each
					round, so carbon dioxide builds up. The urge to breathe comes from CO₂, not a lack of oxygen, so
					this trains you to stay calm with it.
				</p>
				<p>
					<strong>O₂ tables</strong> keep a long rest (two minutes) and lengthen the hold each round, up to
					80% of your best. They train the body to cope with less oxygen.
				</p>
				<p>
					Breathe calmly through the rests: slow, with long breaths out. Take a full but relaxed breath before
					each hold; don't force it.
				</p>
			</Section>

			<Section title="A week of training">
				<table className="w-full">
					<tbody>
						{WEEK.map((row) => (
							<tr key={row.day} className="border-b border-border/60">
								<th scope="row" className="py-1.5 pr-3 text-left align-top font-medium whitespace-nowrap">
									{row.day}
								</th>
								<td className="py-1.5">{row.what}</td>
							</tr>
						))}
					</tbody>
				</table>
				<p className="text-muted-foreground">
					One table a day at most, at least two hours after eating. Rest days count: progress comes from
					regular, relaxed practice, not from pushing hard.
				</p>
			</Section>

			<Section title="Contractions and the BOLT score">
				<p>
					Contractions are involuntary spasms of the diaphragm as CO₂ rises. They're normal, and not a reason
					to stop. Where the first one comes, as a share of the hold, is the plainest sign of CO₂ tolerance:
					the{" "}
					<Link to="/history" className="underline">
						History
					</Link>{" "}
					page charts it for your CO₂ tables.
				</p>
				<p>
					The BOLT score measures the same thing at rest: seconds after a normal breath out until the first
					urge to breathe. Under 20 is low, 40 is the goal.
				</p>
			</Section>

			<Section title="Install the app" id="install">
				<p>Installed, it opens full screen and works with no connection.</p>
				<ul className="flex list-disc flex-col gap-1.5 pl-5">
					<li>
						<strong>iPhone or iPad (Safari):</strong> tap Share, then Add to Home Screen.
					</li>
					<li>
						<strong>Android (Chrome):</strong> tap Install app at the foot of this app's menu, or in Chrome's
						⋮ menu.
					</li>
					<li>
						<strong>Computer (Chrome or Edge):</strong> click the install icon in the address bar, or Install
						app in the menu.
					</li>
				</ul>
				<p className="text-muted-foreground">
					On an iPhone, vibration isn't available, and sound plays only with the ringer on.
				</p>
			</Section>
		</div>
	);
}

function Section({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
	return (
		<Card id={id} className="scroll-mt-20">
			<CardHeader>
				<CardTitle>{title}</CardTitle>
			</CardHeader>
			<CardContent className="flex flex-col gap-3 text-sm leading-relaxed">{children}</CardContent>
		</Card>
	);
}
