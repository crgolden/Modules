#!/usr/bin/env node
import { printLine } from '../console.io';
import type { Disk } from '../disk';
import { nodeDisk } from '../disk.io';
import { checkDesignUtilities } from './check';

export const PASSED_EXIT_CODE = 0;
export const FAILED_EXIT_CODE = 1;

export function commandEntryPoint(): string {
  return __filename;
}

export function runDesignUtilitiesCheck(repoRoot: string, print: (line: string) => void, disk: Disk = nodeDisk): number {
  const { passed, report } = checkDesignUtilities({ repoRoot }, disk);
  for (const line of report) {
    print(line);
  }
  return passed ? PASSED_EXIT_CODE : FAILED_EXIT_CODE;
}

if (require.main === module) {
  process.exitCode = runDesignUtilitiesCheck(process.cwd(), printLine);
}
