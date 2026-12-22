import { Button } from "@breath/ui/shadcn/ui/button";
import { LoaderCircle, Pencil, Save, Trash2, X } from "lucide-react";

interface EditingControlsProps {
	className?: string;
	/** what's being edited, for the buttons' names to screen readers and their tooltips: "Edit Food" */
	what?: string;
	/** the form the Save button submits; without one, Save calls onSave */
	formId?: string;
	isDirty?: boolean;
	isEditing: boolean;
	isSaving?: boolean;
	/** needed while editing (the Cancel button); not before */
	onCancel?: () => void;
	/** while editing, a Delete button calls this (which should ask first); without it, there's no Delete */
	onDelete?: () => void | Promise<void>;
	isDeleting?: boolean;
	/** without it, there's no Edit button (an editor that's always editing) */
	onEdit?: () => void;
	onSave?: () => void | Promise<void>;
}

/**
 * Edit, then Save or Cancel (and Delete, when it can be deleted): the controls of anything that shows something and
 * can edit it, the app's one set of them. Always icons, named by their
 * tooltips and to screen readers. Save is only on once something has changed.
 */
export function EditingControls({
	className,
	what,
	formId,
	isDirty = false,
	isEditing,
	isSaving = false,
	onCancel,
	onDelete,
	isDeleting = false,
	onEdit,
	onSave,
}: EditingControlsProps) {
	const named = (action: string) => (what ? `${action} ${what}` : action);
	if (!isEditing) {
		if (!onEdit) return null;
		return (
			<div className={className ?? "flex items-center gap-1"}>
				<Button
					type="button"
					variant="ghost"
					size="icon-sm"
					onClick={onEdit}
					title={named("Edit")}
					aria-label={named("Edit")}
				>
					<Pencil aria-hidden="true" className="h-4 w-4" />
				</Button>
			</div>
		);
	}
	return (
		<div className={className ?? "flex items-center gap-1"}>
			{onDelete && (
				<Button
					type="button"
					variant="ghost"
					size="icon-sm"
					className="text-destructive"
					disabled={isSaving || isDeleting}
					onClick={() => void onDelete()}
					title={isDeleting ? "Deleting…" : named("Delete")}
					aria-label={named("Delete")}
				>
					{isDeleting ? (
						<LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
					) : (
						<Trash2 aria-hidden="true" className="h-4 w-4" />
					)}
				</Button>
			)}
			<Button
				type={formId ? "submit" : "button"}
				form={formId}
				size="icon-sm"
				disabled={!isDirty || isSaving || isDeleting}
				onClick={formId ? undefined : () => void onSave?.()}
				title={isSaving ? "Saving…" : named("Save")}
				aria-label={named("Save")}
			>
				{isSaving ? (
					<LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
				) : (
					<Save aria-hidden="true" className="h-4 w-4" />
				)}
			</Button>
			<Button
				type="button"
				variant="ghost"
				size="icon-sm"
				disabled={isSaving || isDeleting}
				onClick={() => onCancel?.()}
				title="Cancel"
				aria-label={named("Cancel editing")}
			>
				<X aria-hidden="true" className="h-4 w-4" />
			</Button>
		</div>
	);
}
