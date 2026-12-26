#!/usr/bin/env node
import { sep } from 'node:path';
import { parseArgs } from 'node:util';
import { Client } from 'pg';
import { printFailure, printLine } from '../console.io';
import type { Disk } from '../disk';
import { nodeDisk } from '../disk.io';
import { publishScenarioResults, runIdentityFromEnvironment } from './publish';
import { RunOutcomeDescriptions } from './run-outcome-constants';
import { parseEnvelopes, runOutcome, runStartedAt, toScenarioResults, type RunOutcome } from './scenario-results';

export const APP_OPTION = 'app';
const APP_OPTION_TYPE = 'string';
const FIRST_COMMAND_ARGUMENT = 2;

export class UsageError extends Error {}

export class OutsideWorkingDirectoryError extends Error {
  constructor(readonly messagesPath: string) {
    super(`${messagesPath} is outside the directory the command was started in, so it is not read.`);
  }
}

export function messagesFileWithin(workingDirectory: string, messagesPath: string, disk: Disk): string {
  const resolved = disk.realPath(messagesPath);
  const baseDirectory = disk.realPath(workingDirectory);
  if (resolved !== baseDirectory && !resolved.startsWith(baseDirectory + sep)) {
    throw new OutsideWorkingDirectoryError(messagesPath);
  }
  return resolved;
}

export function describeOutcome(outcome: RunOutcome): string {
  if (outcome.finishedAt === null) {
    return RunOutcomeDescriptions.unfinished;
  }
  return outcome.success ? RunOutcomeDescriptions.succeeded : RunOutcomeDescriptions.failed;
}

export interface PublishCommand {
  readonly app: string;
  readonly messagesPath: string;
}

export function parsePublishCommand(args: readonly string[]): PublishCommand {
  const { values, positionals } = parseArgs({
    args: [...args],
    options: { [APP_OPTION]: { type: APP_OPTION_TYPE } },
    allowPositionals: true,
  });
  const app = values[APP_OPTION];
  const [messagesPath] = positionals;
  if (app === undefined || app.trim().length === 0 || messagesPath === undefined || positionals.length !== 1) {
    throw new UsageError(`Usage: publish-bdd-results --${APP_OPTION} <app> <cucumber-messages.ndjson>`);
  }
  return { app, messagesPath };
}

export async function runPublishCommand(args: readonly string[], environment: NodeJS.ProcessEnv): Promise<number> {
  const command = parsePublishCommand(args);
  const run = runIdentityFromEnvironment(command.app, environment);
  const envelopes = parseEnvelopes(nodeDisk.readText(messagesFileWithin(process.cwd(), command.messagesPath, nodeDisk)));
  const results = toScenarioResults(envelopes);
  const outcome = runOutcome(envelopes);
  const client = new Client();
  await client.connect();
  try {
    await publishScenarioResults(client, run, runStartedAt(envelopes), outcome, results);
  } finally {
    await client.end();
  }
  printLine(`Published ${results.length} scenario results for ${run.app} run ${run.runId}.${run.runAttempt}. ${describeOutcome(outcome)}`);
  return 0;
}

if (require.main === module) {
  runPublishCommand(process.argv.slice(FIRST_COMMAND_ARGUMENT), process.env).then(
    (code) => {
      process.exitCode = code;
    },
    (error: unknown) => {
      printFailure(error);
      process.exitCode = 1;
    },
  );
}
