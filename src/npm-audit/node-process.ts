export interface ProcessOutput {
  readonly stdout: string;
  readonly stderr: string;
}

export type NodeProcessRunner = (args: readonly string[], workingDirectory: string) => ProcessOutput;
