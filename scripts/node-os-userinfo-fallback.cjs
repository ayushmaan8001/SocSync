// This file is loaded with Node's CommonJS --require preload option.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const os = require('node:os');

try {
  os.userInfo();
} catch {
  Object.defineProperty(os, 'userInfo', {
    configurable: true,
    value: () => ({
      uid: -1,
      gid: -1,
      username: process.env.USERNAME || 'socsync-local',
      homedir: process.env.USERPROFILE || process.cwd(),
      shell: null,
    }),
  });
}
