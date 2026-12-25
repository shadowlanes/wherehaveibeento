import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { logger } from "./logger";

export const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }, {
        onPoolError: (error) => logger.warn({ err: error }, "Lost an idle database connection")
    }),
    // Keeps excerpts of the source code out of error messages, and so out of the logs.
    errorFormat: "minimal"
});
