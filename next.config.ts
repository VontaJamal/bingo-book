import type { NextConfig } from "next";

const config: NextConfig = {
  env: { HAS_ACCOUNTS: process.env.DATABASE_URL ? "yes" : "no" },
};

export default config;
