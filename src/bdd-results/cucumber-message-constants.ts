export const TestStepResultStatuses = {
  unknown: 'UNKNOWN',
  passed: 'PASSED',
  skipped: 'SKIPPED',
  pending: 'PENDING',
  undefined: 'UNDEFINED',
  ambiguous: 'AMBIGUOUS',
  failed: 'FAILED',
} as const;

export const PickleStepTypes = {
  unknown: 'Unknown',
  context: 'Context',
  action: 'Action',
  outcome: 'Outcome',
} as const;
