export function writeOutput(text: string): void {
  process.stdout.write(text);
}

export function writeError(text: string): void {
  process.stderr.write(text);
}

export function printLine(line: string): void {
  writeOutput(`${line}\n`);
}

export function printFailure(error: unknown): void {
  writeError(`${error instanceof Error ? error.message : String(error)}\n`);
}
