#!/usr/bin/env node
import { dirname, join } from 'node:path';
import { printLine } from '../console.io';
import type { Disk } from '../disk';
import { nodeDisk } from '../disk.io';
import { EXCEPTIONS_FILE, evaluateAudit, type AuditException, type AuditReport } from './audit';
import type { NodeProcessRunner } from './node-process';
import { runNodeProcess } from './node-process.io';

export const PASSED_EXIT_CODE = 0;
export const FAILED_EXIT_CODE = 1;
export const NPM_EXEC_PATH_VARIABLE = 'npm_execpath';
export const AUDIT_ARGUMENTS = ['audit', '--json'] as const;

export const PROJECT_FILE_PATTERN = /\.(esproj|csproj|props|targets)$/;
export const AUDIT_DISABLED_PATTERN = /<ShouldRunNpmAudit>\s*false\s*<\/ShouldRunNpmAudit>/i;
export const REPOSITORY_MARKER = '.git';

export function commandEntryPoint(): string {
  return __filename;
}

export function auditDisabledLine(projectFile: string): string {
  return `FAIL ${projectFile} sets ShouldRunNpmAudit to false; the build's own npm audit must stay on`;
}

export function projectFilesDisablingAudit(packageRoot: string, disk: Disk = nodeDisk): string[] {
  const offenders: string[] = [];
  for (let directory = packageRoot; ; directory = dirname(directory)) {
    for (const name of disk.entriesOf(directory).filter((entry) => PROJECT_FILE_PATTERN.test(entry))) {
      const path = join(directory, name);
      if (AUDIT_DISABLED_PATTERN.test(disk.readText(path))) {
        offenders.push(path);
      }
    }
    if (disk.exists(join(directory, REPOSITORY_MARKER)) || dirname(directory) === directory) {
      return offenders;
    }
  }
}

export function readExceptions(packageRoot: string, disk: Disk = nodeDisk): AuditException[] {
  const path = join(packageRoot, EXCEPTIONS_FILE);
  return disk.exists(path) ? (JSON.parse(disk.readText(path)) as AuditException[]) : [];
}

export function runNpmAudit(packageRoot: string, npmExecPath: string | undefined, runNode: NodeProcessRunner = runNodeProcess): AuditReport {
  if (npmExecPath === undefined) {
    return { error: `${NPM_EXEC_PATH_VARIABLE} is not set; run this command through npm (an npm script or npx)` };
  }
  const run = runNode([npmExecPath, ...AUDIT_ARGUMENTS], packageRoot);
  try {
    return JSON.parse(run.stdout) as AuditReport;
  } catch {
    return { error: run.stderr };
  }
}

export function runAuditCheck(packageRoot: string, auditReport: AuditReport, today: Date, print: (line: string) => void, disk: Disk = nodeDisk): number {
  const { passed, report } = evaluateAudit(auditReport, readExceptions(packageRoot, disk), today);
  const disabling = projectFilesDisablingAudit(packageRoot, disk);
  for (const line of [...report, ...disabling.map(auditDisabledLine)]) {
    print(line);
  }
  return passed && disabling.length === 0 ? PASSED_EXIT_CODE : FAILED_EXIT_CODE;
}

if (require.main === module) {
  const packageRoot = process.cwd();
  process.exitCode = runAuditCheck(packageRoot, runNpmAudit(packageRoot, process.env[NPM_EXEC_PATH_VARIABLE]), new Date(), printLine);
}
