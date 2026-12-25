import type { RequestHandler } from "express";
import pino from "pino";

// Prisma puts the query's arguments in its messages, before a last paragraph that says what went wrong.
export function withoutQuery(message: string): string {
    return message.includes("invocation") ? message.trim().split(/\n\s*\n/).at(-1)! : message;
}

// Only these fields are logged. Library errors can carry query arguments, database rows or
// request bodies in their other fields, which hold emails and travel dates.
function serializeError(error: unknown): unknown {
    if (!(error instanceof Error)) return { message: typeof error === "string" ? error : `Non-error thrown (${typeof error})` };
    const { code } = error as { code?: unknown };
    const message = withoutQuery(error.message);
    // The stack repeats the full message, so keep only its frames.
    const frames = error.stack?.split("\n").filter((line) => /^\s+at /.test(line)) ?? [];
    return {
        type: error.name,
        message,
        code: typeof code === "string" ? code : undefined,
        stack: [`${error.name}: ${message}`, ...frames].join("\n"),
        cause: error.cause instanceof Error ? serializeError(error.cause) : undefined
    };
}

// One JSON object per line on stdout, which Docker collects and Dozzle reads.
// Levels are written as words, not Pino's numbers, so log viewers recognise them.
export const logger = pino({
    level: process.env.LOG_LEVEL || "info",
    base: undefined,
    timestamp: pino.stdTimeFunctions.isoTime,
    formatters: { level: (label) => ({ level: label }) },
    serializers: { err: serializeError }
});

// Logs each finished request. Record ids, handles and query strings (which hold OAuth codes) are left out.
export const logRequests: RequestHandler = (req, res, next) => {
    const start = performance.now();
    res.on("finish", () => {
        const path = req.route?.path ?? req.originalUrl.split("?")[0];
        if (path === "/api/health" && res.statusCode < 400) return;

        const level = res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info";
        logger[level]({
            method: req.method,
            path,
            status: res.statusCode,
            duration_ms: Math.round(performance.now() - start),
            reason: res.locals.reason,
            err: res.locals.err
        }, `${req.method} ${path} ${res.statusCode}`);
    });
    next();
};
