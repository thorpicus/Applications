import { create } from "zustand";

export interface ConfirmRequest {
	title?: string;
	message: string;
	/** the label of the button that goes ahead; "Delete" by default */
	confirmText?: string;
	/** the button that goes ahead is red, for something that deletes or can't be undone; true by default */
	destructive?: boolean;
}

interface ConfirmState {
	request: (ConfirmRequest & { resolve: (ok: boolean) => void }) | null;
}

export const useConfirmStore = create<ConfirmState>()(() => ({ request: null }));

/**
 * Asks the user to confirm in the app's confirmation dialog, in place of window.confirm.
 * Resolves true on Continue and false on Cancel or when the dialog is closed.
 */
export function confirmAction(request: ConfirmRequest): Promise<boolean> {
	const previous = useConfirmStore.getState().request;
	previous?.resolve(false);
	return new Promise((resolve) => useConfirmStore.setState({ request: { ...request, resolve } }));
}

export function settleConfirm(ok: boolean) {
	const current = useConfirmStore.getState().request;
	if (!current) return;
	useConfirmStore.setState({ request: null });
	current.resolve(ok);
}
