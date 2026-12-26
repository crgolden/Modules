import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import type { Disk } from './disk';

const TEXT_ENCODING = 'utf8';

export const nodeDisk: Disk = {
  exists: (path) => existsSync(path),
  isDirectory: (path) => statSync(path).isDirectory(),
  entriesOf: (directory) => readdirSync(directory),
  readText: (path) => readFileSync(path, TEXT_ENCODING),
  realPath: (path) => realpathSync(path),
};
