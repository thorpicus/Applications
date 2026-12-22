import { getEnvServer } from "@breath/env";

const envServer = getEnvServer();
const healthUrl = `http://127.0.0.1:${envServer.PORT}/health`;

try {
	const response = await fetch(healthUrl, { signal: AbortSignal.timeout(5000) });
	if (!response.ok) {
		console.error(`Server health check failed: ${response.status} ${healthUrl}`);
		process.exitCode = 1;
	}
} catch (error) {
	console.error(`Server health check failed: ${healthUrl}`, error);
	process.exitCode = 1;
}
