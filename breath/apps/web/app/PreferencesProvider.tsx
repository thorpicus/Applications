import { useEffect } from "react";
import { applyTheme, DARK_MODE_MEDIA_QUERY } from "@/lib/theme";
import { usePreferencesStore } from "@/stores/preferences.store";

/** Applies the chosen theme to the document, following the system setting when it's "system". */
export function PreferencesProvider() {
	const theme = usePreferencesStore((state) => state.theme);

	useEffect(() => {
		applyTheme(theme);
		if (theme !== "system") return;

		const media = window.matchMedia(DARK_MODE_MEDIA_QUERY);
		const handleChange = () => applyTheme("system");
		media.addEventListener("change", handleChange);
		return () => media.removeEventListener("change", handleChange);
	}, [theme]);

	return null;
}
