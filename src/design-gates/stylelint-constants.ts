export const COLOR_PROPERTIES = [
  'color',
  'background',
  'background-color',
  'border',
  'border-color',
  'border-top',
  'border-right',
  'border-bottom',
  'border-left',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'outline',
  'outline-color',
  'fill',
  'stroke',
  'accent-color',
  'caret-color',
  'box-shadow',
  'text-shadow',
  'text-decoration-color',
] as const;

export const TOKEN_ONLY_VALUES: Readonly<Record<string, readonly string[]>> = {
  'font-size': ['/^var[(]--text-/', 'inherit'],
  'font-weight': ['/^var[(]--font-weight-/', 'inherit'],
  'letter-spacing': ['/^var[(]--tracking-/', 'normal', 'inherit'],
  'font-family': ['/^var[(]--font-/', 'inherit'],
  'line-height': ['/^var[(]--leading-/', '/^[0-9]+(?:[.][0-9]+)?$/', 'inherit'],
  'box-shadow': ['/^var[(]--shadow-/', 'none'],
  'z-index': ['/^var[(]--z-/', 'auto', '0'],
};

export const StylelintRules = {
  disallowedValues: 'declaration-property-value-disallowed-list',
  allowedValues: 'declaration-property-value-allowed-list',
} as const;

export const THEME_TOKEN_FAMILIES = '--text-*, --font-weight-*, --tracking-*, --font-*, --leading-*, --shadow-*, --z-*';
