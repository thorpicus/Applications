import { readFile, stat } from "node:fs/promises";
import { join, resolve } from "node:path";
import { logger } from "@breath/lib";
import { Hono } from "hono";
import { secureHeaders } from "hono/secure-headers";
import { serveStatic } from "hono/serve-static";

/** The built web app (bun run build). */
const WEB_DIR = resolve(import.meta.dirname, "../../../web/dist");

interface HonoLayerData {
	app: Hono;
}

interface HonoLayerOptions {
	/** the built web app; default apps/web/dist */
	webDir?: string;
}

let _instanceData: HonoLayerData | null = null;

function getOrCreate(options: HonoLayerOptions = {}): HonoLayerData {
	_instanceData ??= { app: createApp(options) };
	return _instanceData;
}

const getContent = async (path: string) => {
	try {
		if (!(await stat(path)).isFile()) return null;
		return await readFile(path);
	} catch {
		return null;
	}
};
const isDir = async (path: string) => (await stat(path).catch(() => null))?.isDirectory() ?? false;

/**
 * Files the browser must always ask for again: the service worker and its precache list decide when the app
 * updates, and index.html names the hashed bundles. Everything under /assets is hashed, so cached for good.
 */
const NO_CACHE = /^\/(sw\.js|workbox-[\w-]+\.js|index\.html|manifest\.webmanifest)?$/;

/** The app: the web pages, with the headers a PWA needs. Without the layer's singleton (tests use this directly). */
function createApp(options: HonoLayerOptions): Hono {
	const app = new Hono();
	const webDir = options.webDir ?? WEB_DIR;

	app.use("*", async (c, next) => {
		const start = Date.now();
		await next();
		logger.debug(`[REQ] ${c.req.method} ${c.req.path} ${c.res.status} took ${Date.now() - start}ms`);
	});

	// MARK: Security headers
	// The pages can't be framed by another site and run only the app's own scripts. Styles may be inline: the
	// charts (Recharts) and dialogs (Radix) set them on elements.
	app.use(
		"*",
		secureHeaders({
			contentSecurityPolicy: {
				defaultSrc: ["'self'"],
				scriptSrc: ["'self'"],
				styleSrc: ["'self'", "'unsafe-inline'"],
				imgSrc: ["'self'", "data:", "blob:"],
				fontSrc: ["'self'", "data:"],
				connectSrc: ["'self'"],
				workerSrc: ["'self'"],
				manifestSrc: ["'self'"],
				mediaSrc: ["'self'", "data:", "blob:"],
				baseUri: ["'self'"],
				formAction: ["'self'"],
				frameAncestors: ["'none'"],
			},
			xFrameOptions: "DENY",
			strictTransportSecurity: false,
			referrerPolicy: "same-origin",
			// The session screen keeps the screen awake (Wake Lock); vibration needs no permission
			permissionsPolicy: { camera: [], microphone: [], geolocation: [], screenWakeLock: ["self"] },
		}),
	);

	app.get("/health", (c) => c.json({ status: "ok" }));

	// MARK: Caching
	app.use("*", async (c, next) => {
		await next();
		const html = c.res.headers.get("Content-Type")?.startsWith("text/html");
		if (html || NO_CACHE.test(c.req.path)) c.header("Cache-Control", "no-cache");
		else if (c.req.path.startsWith("/assets/"))
			c.header("Cache-Control", "public, max-age=31536000, immutable");
	});

	// MARK: Web app
	// Unknown paths fall back to index.html for the SPA's own routes.
	app.use("/*", serveStatic({ root: webDir, getContent, join, isDir }));
	app.get("*", serveStatic({ root: webDir, path: "index.html", getContent, join }));

	app.onError((error, c) => {
		logger.error("Unhandled error", { error: error.message });
		return c.json({ error: error.message }, 500);
	});

	return app;
}

function shutdown(): Promise<void> {
	_instanceData = null;
	return Promise.resolve();
}

export default {
	getOrCreate,
	shutdown,
};
