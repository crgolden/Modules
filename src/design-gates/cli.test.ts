import assert from 'node:assert/strict';
import { test } from 'node:test';
import { join, sep } from 'node:path';
import { BUILT_DIRECTORY, SOURCE_DIRECTORY, THEME_STYLESHEET, checkDesignUtilities } from './check';
import { FAILED_EXIT_CODE, PASSED_EXIT_CODE, runDesignUtilitiesCheck } from './cli';
import { newText } from '../testing';
import { MemoryDisk } from '../testing/memory-disk';

interface UnbuiltApp {
  readonly disk: MemoryDisk;
  readonly repoRoot: string;
  readonly utility: string;
  readonly token: string;
}

function unbuiltApp(): UnbuiltApp {
  const disk = new MemoryDisk();
  const repoRoot = join(sep, newText());
  const token = `--color-${newText()}`;
  const utility = newText();
  disk.addFile(join(repoRoot, SOURCE_DIRECTORY, THEME_STYLESHEET), `@theme {\n  ${token}: oklch(0.5 0 0);\n}\n`);
  disk.addFile(join(repoRoot, SOURCE_DIRECTORY, `${newText()}.html`), `<div class="${utility}"></div>`);
  return { disk, repoRoot, utility, token };
}

function builtApp(): UnbuiltApp {
  const app = unbuiltApp();
  app.disk.addFile(join(app.repoRoot, BUILT_DIRECTORY, `${newText()}.css`), `.${app.utility}{color:var(${app.token})}`);
  return app;
}

test('the command exits clean for a built app whose classes and tokens ship', () => {
  const { disk, repoRoot } = builtApp();
  const printed: string[] = [];

  const exitCode = runDesignUtilitiesCheck(repoRoot, (line) => printed.push(line), disk);

  assert.equal(exitCode, PASSED_EXIT_CODE, printed.join('\n'));
});

test('the command prints the whole report and exits non-zero for an app with no build', () => {
  const { disk, repoRoot } = unbuiltApp();
  const printed: string[] = [];
  const expectedReport = checkDesignUtilities({ repoRoot }, disk).report;

  const exitCode = runDesignUtilitiesCheck(repoRoot, (line) => printed.push(line), disk);

  assert.equal(exitCode, FAILED_EXIT_CODE);
  assert.deepEqual(printed, expectedReport);
});
