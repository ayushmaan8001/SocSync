import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const command = process.argv[2];
const packages = {
  api: resolve(root, 'apps/api'),
  web: resolve(root, 'apps/web'),
  shared: resolve(root, 'packages/shared'),
  validation: resolve(root, 'packages/validation'),
};

const tools = {
  tsc: () => resolve(root, 'node_modules/typescript/bin/tsc'),
  nest: (pkg) => resolve(pkg, 'node_modules/@nestjs/cli/bin/nest.js'),
  next: (pkg) => resolve(pkg, 'node_modules/next/dist/bin/next'),
  drizzle: (pkg) => resolve(pkg, 'node_modules/drizzle-kit/bin.cjs'),
  tsx: (pkg) => resolve(pkg, 'node_modules/tsx/dist/cli.mjs'),
};

function start(executable, args, cwd, stdio = 'inherit', env = process.env) {
  return spawn(process.execPath, [executable, ...args], { cwd, stdio, env, windowsHide: true });
}

function run(executable, args, cwd, env = process.env) {
  return new Promise((resolveRun, reject) => {
    const child = start(executable, args, cwd, 'inherit', env);
    child.once('error', reject);
    child.once('exit', (code) => {
      if (code === 0) resolveRun();
      else reject(new Error(`${executable} exited with code ${code}`));
    });
  });
}

function localToolEnvironment() {
  const fallbackPath = resolve(root, 'scripts/node-os-userinfo-fallback.cjs').replaceAll('\\', '/');
  const nodeOptions = [process.env.NODE_OPTIONS, `--require=${fallbackPath}`].filter(Boolean).join(' ');
  return { ...process.env, NODE_OPTIONS: nodeOptions };
}

async function checkTypes() {
  await run(tools.tsc(packages.api), ['--noEmit', '-p', 'tsconfig.json'], packages.api);
  await run(tools.tsc(packages.web), ['--noEmit', '-p', 'tsconfig.json'], packages.web);
  await run(tools.tsc(packages.shared), ['--noEmit', '-p', 'tsconfig.json'], packages.shared);
  await run(tools.tsc(packages.validation), ['--noEmit', '-p', 'tsconfig.json'], packages.validation);
}

async function build() {
  await run(tools.nest(packages.api), ['build'], packages.api);
  await run(tools.next(packages.web), ['build'], packages.web);
}

async function dev() {
  await run(tools.nest(packages.api), ['build'], packages.api);
  const children = [
    spawn(process.execPath, [resolve(packages.api, 'dist/main.js')], {
      cwd: packages.api,
      stdio: 'inherit',
      windowsHide: true,
    }),
    start(tools.next(packages.web), ['dev', '--hostname', '0.0.0.0', '--port', '3000'], packages.web),
  ];
  let stopping = false;
  const stop = () => {
    stopping = true;
    children.forEach((child) => {
      if (child.exitCode === null && child.signalCode === null) child.kill('SIGTERM');
    });
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  await Promise.all(children.map((child) => new Promise((resolveRun, reject) => {
    child.once('error', reject);
    child.once('exit', (code) => {
      const wasStopping = stopping;
      if (!stopping) stop();
      if (wasStopping || code === 0) resolveRun();
      else reject(new Error(`Development process exited with code ${code}`));
    });
  })));
}

const actions = {
  typecheck: checkTypes,
  build,
  dev,
  'db:generate': () => run(tools.drizzle(packages.api), ['generate', '--config', 'drizzle.config.ts'], packages.api),
  'db:migrate': () => run(tools.tsx(packages.api), ['src/database/migrate.ts'], packages.api, localToolEnvironment()),
  'db:seed': () => run(tools.tsx(packages.api), ['src/database/seed.ts'], packages.api, localToolEnvironment()),
};

if (!(command in actions)) {
  throw new Error(`Unknown workspace command: ${command ?? '(missing)'}`);
}

await actions[command]();
