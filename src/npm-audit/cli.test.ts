import assert from 'node:assert/strict';
import { test } from 'node:test';
import { join, sep } from 'node:path';
import { EXCEPTIONS_FILE, noVerdictLine, staleLine, type AuditException, type AuditReport } from './audit';
import {
  AUDIT_ARGUMENTS,
  FAILED_EXIT_CODE,
  PASSED_EXIT_CODE,
  REPOSITORY_MARKER,
  auditDisabledLine,
  readExceptions,
  runAuditCheck,
  runNpmAudit,
} from './cli';
import { newCount, newCountCeiling, newText } from '../testing';
import { MemoryDisk } from '../testing/memory-disk';

const CLEAN_REPORT: AuditReport = { vulnerabilities: {} };

interface CheckedPackage {
  readonly disk: MemoryDisk;
  readonly packageRoot: string;
}

interface CheckRun {
  readonly exitCode: number;
  readonly printed: readonly string[];
}

function emptyPackage(): CheckedPackage {
  const disk = new MemoryDisk();
  const packageRoot = join(sep, newText());
  disk.addDirectory(join(packageRoot, REPOSITORY_MARKER));
  return { disk, packageRoot };
}

function projectSettingAudit(disk: MemoryDisk, directory: string, value: boolean): string {
  const projectFile = join(directory, `${newText()}.esproj`);
  disk.addFile(projectFile, `<Project><PropertyGroup><ShouldRunNpmAudit>${value}</ShouldRunNpmAudit></PropertyGroup></Project>`);
  return projectFile;
}

function newException(today: Date): AuditException {
  const expires = new Date(today.getTime() + newCount() * newCountCeiling()).toISOString();
  return { advisory: `GHSA-${newText()}`, through: [newText()], expires, reason: newText() };
}

function check(checked: CheckedPackage, auditReport: AuditReport, today: Date = new Date()): CheckRun {
  const printed: string[] = [];
  const exitCode = runAuditCheck(checked.packageRoot, auditReport, today, (line) => printed.push(line), checked.disk);
  return { exitCode, printed };
}

test('a package with no exceptions file has no exceptions', () => {
  const { disk, packageRoot } = emptyPackage();

  assert.deepEqual(readExceptions(packageRoot, disk), []);
});

test('the command reads the exceptions file beside the package and fails a stale entry', () => {
  const today = new Date();
  const exception = newException(today);
  const checked = emptyPackage();
  checked.disk.addFile(join(checked.packageRoot, EXCEPTIONS_FILE), JSON.stringify([exception]));

  assert.deepEqual(check(checked, CLEAN_REPORT, today), { exitCode: FAILED_EXIT_CODE, printed: [staleLine(exception)] });
});

test('control: the command passes a clean report in a package with no exceptions', () => {
  assert.deepEqual(check(emptyPackage(), CLEAN_REPORT), { exitCode: PASSED_EXIT_CODE, printed: [] });
});

test('must-block: a project file beside the package setting ShouldRunNpmAudit false fails a clean audit', () => {
  const checked = emptyPackage();
  const projectFile = projectSettingAudit(checked.disk, checked.packageRoot, false);

  assert.deepEqual(check(checked, CLEAN_REPORT), { exitCode: FAILED_EXIT_CODE, printed: [auditDisabledLine(projectFile)] });
});

test('must-block: a project file in an ancestor up to the repository root setting it false is found too', () => {
  const { disk, packageRoot: repositoryRoot } = emptyPackage();
  const packageRoot = join(repositoryRoot, newText());
  disk.addDirectory(packageRoot);
  const projectFile = projectSettingAudit(disk, repositoryRoot, false);

  assert.deepEqual(check({ disk, packageRoot }, CLEAN_REPORT), { exitCode: FAILED_EXIT_CODE, printed: [auditDisabledLine(projectFile)] });
});

test('control: a project file above the repository root is not the package\'s own and is not read', () => {
  const { disk, packageRoot: repositoryRoot } = emptyPackage();
  const packageRoot = join(repositoryRoot, newText());
  disk.addDirectory(join(packageRoot, REPOSITORY_MARKER));
  projectSettingAudit(disk, repositoryRoot, false);

  assert.deepEqual(check({ disk, packageRoot }, CLEAN_REPORT), { exitCode: PASSED_EXIT_CODE, printed: [] });
});

test('control: a project file keeping ShouldRunNpmAudit true passes a clean audit', () => {
  const checked = emptyPackage();
  projectSettingAudit(checked.disk, checked.packageRoot, true);

  assert.deepEqual(check(checked, CLEAN_REPORT), { exitCode: PASSED_EXIT_CODE, printed: [] });
});

test('must-block: run outside npm, the audit has no report and the check is no verdict', () => {
  const checked = emptyPackage();

  assert.deepEqual(check(checked, runNpmAudit(checked.packageRoot, undefined)), { exitCode: FAILED_EXIT_CODE, printed: [noVerdictLine()] });
});

test('the audit runs the npm that launched the command, in the package, and reads its report', () => {
  const npmExecPath = newText();
  const packageRoot = newText();
  const started: unknown[] = [];

  const report = runNpmAudit(packageRoot, npmExecPath, (args, workingDirectory) => {
    started.push({ args, workingDirectory });
    return { stdout: JSON.stringify(CLEAN_REPORT), stderr: newText() };
  });

  assert.deepEqual(report, CLEAN_REPORT);
  assert.deepEqual(started, [{ args: [npmExecPath, ...AUDIT_ARGUMENTS], workingDirectory: packageRoot }]);
});

test('must-block: npm output that is not a report carries what npm said as the error', () => {
  const stderr = newText();

  const report = runNpmAudit(newText(), newText(), () => ({ stdout: newText(), stderr }));

  assert.deepEqual(report, { error: stderr });
});
