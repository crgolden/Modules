export const CASE_INSENSITIVE = 'i';

export const ESCAPED_CHARACTER = '$1';

export const FailureExplanations = {
  hostClassNotLiteral: 'Its class names are invisible to this check and to Tailwind alike.',
  undeclaredUtility: 'Under Tailwind that is a mistyped utility, which the compiler drops in silence.',
  reachedUnderAncestorOnly: 'so every usage outside that ancestor renders unstyled.',
  directiveConflict: 'the winner would be decided by stylesheet order. Use a variant, another directive, or no utility.',
  unanalyzableBinding: 'A whole-attribute [class] expression hides its class names from this check.',
} as const;
