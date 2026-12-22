// A small structured logger with the same shape as a pino logger (info/warn/error/debug and
// child loggers), so a request's log lines carry its id. Writes to the console.

type Fields = Record<string, unknown>;

export interface Logger {
	child(fields: Fields): Logger;
	debug(message: string, fields?: Fields): void;
	error(message: string, fields?: Fields): void;
	info(message: string, fields?: Fields): void;
	warn(message: string, fields?: Fields): void;
}

const DEBUG = process.env.LOG_LEVEL === "debug";

function format(message: string, fields: Fields): string {
	const parts: string[] = [];
	for (const [key, value] of Object.entries(fields)) {
		parts.push(`${key}=${typeof value === "string" ? value : JSON.stringify(value)}`);
	}
	return parts.length ? `${message} ${parts.join(" ")}` : message;
}

export function createLogger(base: Fields = {}): Logger {
	return {
		child: (fields) => createLogger({ ...base, ...fields }),
		debug: (message, fields = {}) => {
			if (DEBUG) console.debug(format(message, { ...base, ...fields }));
		},
		error: (message, fields = {}) => console.error(format(message, { ...base, ...fields })),
		info: (message, fields = {}) => console.log(format(message, { ...base, ...fields })),
		warn: (message, fields = {}) => console.warn(format(message, { ...base, ...fields })),
	};
}

export const logger: Logger = createLogger();
