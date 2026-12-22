import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@breath/ui/shadcn/ui/alert-dialog";
import { settleConfirm, useConfirmStore } from "@/stores/confirm.store";

interface ConfirmationDialogProps {
	confirmText?: string;
	destructive?: boolean;
	message: string;
	onCancel: () => void;
	onContinue: () => void;
	onOpenChange: (open: boolean) => void;
	open: boolean;
	title: string;
}

/** A confirmation before something that can't be undone. */
function ConfirmationDialog({
	open,
	onOpenChange,
	message,
	title,
	confirmText = "Continue",
	destructive = true,
	onCancel,
	onContinue,
}: ConfirmationDialogProps) {
	return (
		<AlertDialog open={open} onOpenChange={onOpenChange}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>{title}</AlertDialogTitle>
					<AlertDialogDescription>{message}</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel onClick={onCancel}>Cancel</AlertDialogCancel>
					<AlertDialogAction variant={destructive ? "destructive" : "default"} onClick={onContinue}>
						{confirmText}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}

/** Shows the dialog that confirmAction asks for. Mounted once, at the app's root. */
export function ConfirmHost() {
	const request = useConfirmStore((state) => state.request);
	return (
		<ConfirmationDialog
			open={request !== null}
			onOpenChange={(open) => {
				if (!open) settleConfirm(false);
			}}
			title={request?.title ?? "Are you absolutely sure?"}
			message={request?.message ?? ""}
			confirmText={request?.confirmText ?? "Delete"}
			destructive={request?.destructive ?? true}
			onCancel={() => settleConfirm(false)}
			onContinue={() => settleConfirm(true)}
		/>
	);
}
