import type { NextConfig } from "next";

// The page is fully static for now, so it can be hosted anywhere.
// Drop `output` when logins arrive and the site needs a server.
const config: NextConfig = {
  output: "export",
  // Its button sits on top of the page. Errors still show.
  devIndicators: false,
};

export default config;
