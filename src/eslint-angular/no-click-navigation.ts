import type { Rule } from 'eslint';
import { CLICK_NAVIGATION_OPTIONS_SCHEMA, ClickNavigationMessageIds, RULE_CATEGORY, RuleDescriptions, RuleMessages } from './rule-constants';
import { CLICK_OUTPUT, MemberNames } from './syntax-constants';

export const SUGGESTED_NAVIGATION_METHODS: readonly string[] = [
  'goToPage',
  'setView',
  'setPage',
  'changePage',
  'changePageSize',
  'changeSort',
  'navigateTo',
  'goTo',
];

const LINK_ATTRIBUTES: readonly string[] = ['href', 'routerLink'];
const PLACEHOLDER_HREFS: ReadonlySet<string> = new Set(['#', 'javascript:void(0)', 'javascript:;']);
const ANCHOR_ELEMENTS: ReadonlySet<string> = new Set(['a', 'area']);

interface TemplateAttribute {
  name: string;
  value?: unknown;
}

interface TemplateOutput {
  name: string;
  sourceSpan?: { start: { offset: number }; end: { offset: number } };
}

interface TemplateElement {
  name: string;
  attributes: TemplateAttribute[];
  inputs: TemplateAttribute[];
  outputs: TemplateOutput[];
  sourceSpan: unknown;
}

interface TemplateLoc {
  start: { line: number; column: number };
  end: { line: number; column: number };
}

const HANDLER_NAME_PATTERN =
  /=\s*"\s*(?:\$event\.preventDefault\(\)\s*;\s*)?([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\(/;

export function handlerNameOf(bindingText: string): string | null {
  const match = HANDLER_NAME_PATTERN.exec(bindingText);
  if (match === null) {
    return null;
  }
  return match[1].split('.').at(-1) ?? null;
}

function attributeNamed(element: TemplateElement, name: string): TemplateAttribute | undefined {
  return [...element.attributes, ...element.inputs].find(a => a.name === name);
}

function hasLinkTarget(element: TemplateElement): boolean {
  return LINK_ATTRIBUTES.some(name => attributeNamed(element, name) !== undefined);
}

function isPlaceholderHref(element: TemplateElement): boolean {
  const href = element.attributes.find(a => a.name === MemberNames.href);
  if (href === undefined || typeof href.value !== 'string') {
    return false;
  }
  const target = href.value.trim();
  return target.length === 0 || PLACEHOLDER_HREFS.has(target);
}

const rule: Rule.RuleModule = {
  meta: {
    type: RULE_CATEGORY,
    docs: { description: RuleDescriptions.clickNavigation },
    schema: [CLICK_NAVIGATION_OPTIONS_SCHEMA],
    messages: {
      [ClickNavigationMessageIds.anchorWithoutHref]: RuleMessages.anchorWithoutHref,
      [ClickNavigationMessageIds.placeholderHref]: RuleMessages.placeholderHref,
      [ClickNavigationMessageIds.clickNavigation]: RuleMessages.clickNavigation,
    },
  },

  create(context) {
    const options = (context.options[0] ?? {}) as { navigationMethods?: string[] };
    const navigationMethods = new Set(options.navigationMethods ?? []);
    const parserServices = context.sourceCode.parserServices as
      | { convertNodeSourceSpanToLoc?: (span: unknown) => TemplateLoc }
      | undefined;
    const templateText = context.sourceCode.getText();

    function locOf(element: TemplateElement): TemplateLoc | undefined {
      return parserServices?.convertNodeSourceSpanToLoc?.(element.sourceSpan);
    }

    return {
      Element(node: unknown) {
        const element = node as TemplateElement;
        const clickOutput = element.outputs.find(o => o.name === CLICK_OUTPUT);
        if (clickOutput === undefined) {
          return;
        }

        const loc = locOf(element);
        if (loc === undefined) {
          return;
        }

        const isAnchor = ANCHOR_ELEMENTS.has(element.name.toLowerCase());

        if (isAnchor && isPlaceholderHref(element)) {
          context.report({ loc, messageId: ClickNavigationMessageIds.placeholderHref, data: { element: element.name } });
          return;
        }

        if (isAnchor && !hasLinkTarget(element)) {
          context.report({ loc, messageId: ClickNavigationMessageIds.anchorWithoutHref, data: { element: element.name } });
          return;
        }

        if (hasLinkTarget(element)) {
          return;
        }

        const span = clickOutput.sourceSpan;
        if (span === undefined) {
          return;
        }
        const handler = handlerNameOf(templateText.slice(span.start.offset, span.end.offset));
        if (handler !== null && navigationMethods.has(handler)) {
          context.report({
            loc,
            messageId: ClickNavigationMessageIds.clickNavigation,
            data: { handler, element: element.name },
          });
        }
      },
    };
  },
};

export default rule;
