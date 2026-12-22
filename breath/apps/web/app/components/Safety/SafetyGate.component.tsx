import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@breath/ui/shadcn/ui/alert-dialog";
import { usePreferencesStore } from "@/stores/preferences.store";
import { SafetyRules } from "./SafetyRules.component";

/** The safety notice, shown until it's accepted. Breath-hold training can cause blackouts. */
export function SafetyGate() {
	const accepted = usePreferencesStore((state) => state.safetyAccepted);
	const set = usePreferencesStore((state) => state.set);
	return (
		<AlertDialog open={!accepted}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Before you start: safety</AlertDialogTitle>
					<AlertDialogDescription>
						Holding your breath can make you black out without warning. This app is for training on dry land
						only.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<SafetyRules />
				<AlertDialogFooter>
					<AlertDialogAction onClick={() => set({ safetyAccepted: true })}>I understand</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
