import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
    schema: "prisma/schema.prisma",
    migrations: { path: "prisma/migrations" },
    // Not env(): the client must also build where no database is configured, such as in Docker.
    datasource: { url: process.env.DATABASE_URL ?? "" }
});
