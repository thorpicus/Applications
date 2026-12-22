import { describe, expect, test } from "bun:test";
import { initials, sidebarColours, textOn } from "../../../../apps/web/src/lib/user-colour";

describe("user colours", () => {
	test("initials: first and last words, at most two letters", () => {
		expect(initials("Alex Thorpe")).toBe("AT");
		expect(initials("sam")).toBe("S");
		expect(initials("  Mary Ann  Smith ")).toBe("MS");
		expect(initials("")).toBe("?");
	});

	test("text inverted to read on the colour", () => {
		expect(textOn("#ffffff")).toBe("#000000");
		expect(textOn("#ffe066")).toBe("#000000");
		expect(textOn("#000000")).toBe("#ffffff");
		expect(textOn("#1e3a8a")).toBe("#ffffff");
	});

	test("the sidebar's colours, or none for something that isn't a colour", () => {
		expect(sidebarColours("#1e3a8a")).toMatchObject({
			"--sidebar": "#1e3a8a",
			"--sidebar-foreground": "#ffffff",
		});
		expect(sidebarColours("blue")).toBeNull();
	});
});
