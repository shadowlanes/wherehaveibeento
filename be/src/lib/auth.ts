import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { logger, withoutQuery } from "./logger";
import { prisma } from "./prisma";
import { claimPendingImport } from "./historyImport";

export const auth = betterAuth({
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3001",
    database: prismaAdapter(prisma, {
        provider: "postgresql",
    }),
    socialProviders: {
        google: {
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
            redirectURI: `${process.env.BETTER_AUTH_URL || "http://localhost:3001"}/api/auth/callback/google`
        },
    },
    trustedOrigins: [
        "http://localhost:8100",
        `${process.env.FRONTEND_URL}`,
    ],
    // Unexpected errors go to Express's error handler. Better Auth would print them as plain text.
    onAPIError: { throw: true },
    logger: {
        // Only errors are taken from the extra arguments, as the rest can hold account details.
        log: (level, message, ...args) => {
            const err = args.map((arg) => arg?.error ?? arg).find((arg) => arg instanceof Error);
            logger[level]({ source: "better-auth", err }, withoutQuery(message) || "Better Auth error");
        },
    },
    databaseHooks: {
        session: {
            create: {
                // Every sign-in creates a session, so a history added later is still picked up.
                after: async (session) => {
                    try {
                        await claimPendingImport(session.userId);
                    } catch (error) {
                        logger.error({ err: error }, "Could not import travel history");
                    }
                },
            },
        },
    },
});
