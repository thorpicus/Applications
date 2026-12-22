import path from "node:path";
import { getEnvWebDev } from "@breath/env";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// Dev: `bun run dev:web` serves the UI on :5175 (WEB_HOST and WEB_PORT change it).
// Build: `bun run build` writes dist/ with the service worker and manifest, which the server (or any static
// host) serves. The service worker precaches every file, so the app runs offline once installed.
const env = getEnvWebDev();

export default defineConfig({
	resolve: {
		dedupe: ["react", "react-dom"],
		alias: {
			"@": path.resolve(import.meta.dirname, "./src"),
			"@app": path.resolve(import.meta.dirname, "./app"),
		},
	},
	plugins: [
		tailwindcss(),
		tanstackRouter({
			target: "react",
			autoCodeSplitting: true,
			routesDirectory: "./app/routes",
			generatedRouteTree: "./app/routeTree.gen.ts",
		}),
		viteReact(),
		VitePWA({
			// A new version waits until the app offers to reload, so a table in progress is never cut short
			registerType: "prompt",
			injectRegister: false,
			includeAssets: ["favicon.svg", "apple-touch-icon-180x180.png"],
			manifest: {
				name: "Breath tables",
				short_name: "Breath",
				description: "CO₂ and O₂ breath-hold tables, max hold and BOLT tests, and paced breathing",
				lang: "en-GB",
				start_url: "/",
				scope: "/",
				display: "standalone",
				orientation: "portrait",
				background_color: "#101418",
				theme_color: "#101418",
				categories: ["health", "fitness", "sports"],
				icons: [
					{ src: "pwa-64x64.png", sizes: "64x64", type: "image/png" },
					{ src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
					{ src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
					{ src: "maskable-icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
				],
			},
			workbox: {
				globPatterns: ["**/*.{js,css,html,svg,png,ico,webmanifest}"],
				navigateFallback: "/index.html",
				cleanupOutdatedCaches: true,
			},
		}),
	],
	server: {
		host: env.WEB_HOST,
		port: env.WEB_PORT,
		strictPort: true,
	},
	build: { outDir: "dist", emptyOutDir: true, chunkSizeWarningLimit: 1000 },
});
