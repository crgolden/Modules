import { CSS_NAMED_COLORS } from './css-named-color-constants';
import { COLOR_PROPERTIES, StylelintRules, THEME_TOKEN_FAMILIES, TOKEN_ONLY_VALUES } from './stylelint-constants';

export const LITERAL_COLOR = [
  String.raw`/#[0-9a-fA-F]{3,8}\b/`,
  String.raw`/^(?!.*var\().*\b(?:rgba?|hsla?|oklch|oklab|lab|lch|color-mix)\(/`,
  String.raw`/(?<![\w-])(?:${CSS_NAMED_COLORS.join('|')})(?![\w-])/`,
];

export const designStylelintConfig = {
  rules: {
    [StylelintRules.disallowedValues]: [
      Object.fromEntries(COLOR_PROPERTIES.map((property) => [property, LITERAL_COLOR])),
      {
        message: (property: string) =>
          `"${property}" uses a literal color. Use a var(--color-*) token from @theme, inherit or currentColor.`,
      },
    ],
    [StylelintRules.allowedValues]: [
      TOKEN_ONLY_VALUES,
      {
        message: (property: string) =>
          `"${property}" must read a Tailwind @theme token (${THEME_TOKEN_FAMILIES}), not a literal.`,
      },
    ],
  },
};
