import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  schema: "prisma/schema.prisma",
  // Empty is fine for `prisma generate`, which runs on every install.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
