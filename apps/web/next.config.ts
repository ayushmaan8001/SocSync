import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import type { NextConfig } from 'next';

const rootEnv = resolve(process.cwd(), '../../.env');
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

const nextConfig: NextConfig = {
  transpilePackages: ['@socsync/shared', '@socsync/validation'],
};

export default nextConfig;
