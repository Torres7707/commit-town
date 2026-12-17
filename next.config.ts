import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Keep Next's managed docs pointer in AGENTS.md, but not its upgrade
    // reminders: framework upgrades are their own ticket.
    agentUpgrade: false,
  },
};

export default nextConfig;
