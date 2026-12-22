import { getEnvServer } from "@breath/env";
import { logger } from "@breath/lib";
import serverLayer from "./layers/hono.layer";

// Serves the built web app (apps/web/dist). Everything the app keeps (tables, history, settings) stays in the
// browser that runs it, so there is no API and no database: once installed, the app works offline.

const envServer = getEnvServer();
const { app } = serverLayer.getOrCreate();

const server = Bun.serve({
	port: envServer.PORT,
	hostname: envServer.HOST,
	fetch: app.fetch,
});

logger.info(`Breath tables running at http://localhost:${envServer.PORT}`);

// MARK: Shutdown
const handleShutdown = async () => {
	logger.info("Performing shutdown. Stopping gracefully...");
	await server.stop(false);
	await serverLayer.shutdown();
	process.exit(0);
};

process.on("SIGINT", handleShutdown);
process.on("SIGTERM", handleShutdown);
