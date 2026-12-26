import { spawnSync } from 'node:child_process';
import type { ProcessOutput } from './node-process';

const OUTPUT_ENCODING = 'utf8';

export function runNodeProcess(args: readonly string[], workingDirectory: string): ProcessOutput {
  const { stdout, stderr } = spawnSync(process.execPath, [...args], { cwd: workingDirectory, encoding: OUTPUT_ENCODING });
  return { stdout, stderr };
}
