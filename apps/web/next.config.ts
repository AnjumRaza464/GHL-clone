import path from 'node:path';
import { loadEnvConfig } from '@next/env';
import type { NextConfig } from 'next';

// One .env for the whole monorepo: load the root file before Next reads process.env.
const root = path.resolve(__dirname, '../..');
loadEnvConfig(root, process.env.NODE_ENV !== 'production', console, true);

const nextConfig: NextConfig = {
  transpilePackages: ['@orbitly/shared'],
  turbopack: { root },
};

export default nextConfig;
