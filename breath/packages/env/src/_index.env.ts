import { z } from "zod/v4";

// Every setting the server and the Vite dev server read, validated once. Only this package reads process.env.
// Bun loads .env from the project root: the server's scripts pass --env-file. Every one has a default.

const blank = (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value);

const serverSchema = z.object({
	PORT: z.preprocess(blank, z.coerce.number().int().positive().default(3002)),
	/** the address to listen on: this machine only, unless in a container (where Docker publishes it locally) */
	HOST: z.preprocess(blank, z.string().default("127.0.0.1")),
});

// The web dev server (vite.config.ts)
const webDevSchema = z.object({
	WEB_HOST: z.preprocess(blank, z.string().default("127.0.0.1")),
	WEB_PORT: z.preprocess(blank, z.coerce.number().int().positive().default(5175)),
});

export type EnvServer = z.infer<typeof serverSchema>;
export type EnvWebDev = z.infer<typeof webDevSchema>;
type RawEnv = Record<string, string | undefined>;

export function getEnvServer(env: RawEnv = process.env): EnvServer {
	return serverSchema.parse(env);
}

export function getEnvWebDev(env: RawEnv = process.env): EnvWebDev {
	return webDevSchema.parse(env);
}
