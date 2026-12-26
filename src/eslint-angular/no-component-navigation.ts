import type { Rule } from 'eslint';
import type { Node } from 'estree';
import { COMPONENT_NAVIGATION_OPTIONS_SCHEMA, ComponentNavigationMessageIds, RULE_CATEGORY, RuleDescriptions, RuleMessages } from './rule-constants';
import { COMPONENT_DECORATOR, MemberNames, NodeTypes, ROUTER_NAME_PART } from './syntax-constants';

export const REDIRECT_CALLBACKS: readonly string[] = ['subscribe', 'then', 'catch', 'finally'];

const NAVIGATION_CALLS: ReadonlySet<string> = new Set(['navigate', 'navigateByUrl']);
const LOCATION_OBJECTS: ReadonlySet<string> = new Set(['location', 'window', 'globalThis', 'document']);

type WalkableNode = Node & { parent?: WalkableNode | null };

function* ancestorsOf(node: WalkableNode): Generator<WalkableNode> {
  for (let current = node.parent; current !== null && current !== undefined; current = current.parent) {
    yield current;
  }
}

function isComponentDecorated(node: WalkableNode): boolean {
  const decorators = (node as unknown as { decorators?: { expression?: unknown }[] }).decorators;
  if (decorators === undefined) {
    return false;
  }
  return decorators.some(d => {
    const expression = d.expression as { callee?: { name?: string }; name?: string } | undefined;
    return expression?.callee?.name === COMPONENT_DECORATOR || expression?.name === COMPONENT_DECORATOR;
  });
}

function enclosingComponent(node: WalkableNode): boolean {
  for (const current of ancestorsOf(node)) {
    if (current.type === NodeTypes.classDeclaration || current.type === NodeTypes.classExpression) {
      return isComponentDecorated(current);
    }
  }
  return false;
}

function enclosingCallbackNames(node: WalkableNode): string[] {
  const names: string[] = [];
  for (const current of ancestorsOf(node)) {
    if (current.type !== NodeTypes.callExpression) {
      continue;
    }
    const callee = current.callee as { type?: string; property?: { name?: string } };
    if (callee.type === NodeTypes.memberExpression && typeof callee.property?.name === 'string') {
      names.push(callee.property.name);
    }
  }
  return names;
}

function enclosingMethodName(node: WalkableNode): string | null {
  for (const current of ancestorsOf(node)) {
    if (current.type === NodeTypes.methodDefinition || current.type === NodeTypes.propertyDefinition) {
      const key = (current as unknown as { key?: { name?: string } }).key;
      return key?.name ?? null;
    }
  }
  return null;
}

function isRouterNavigation(node: { callee?: unknown }): boolean {
  const callee = node.callee as
    | { type?: string; property?: { name?: string }; object?: { property?: { name?: string }; name?: string } }
    | undefined;
  if (callee?.type !== NodeTypes.memberExpression || typeof callee.property?.name !== 'string') {
    return false;
  }
  if (!NAVIGATION_CALLS.has(callee.property.name)) {
    return false;
  }
  const objectName = callee.object?.property?.name ?? callee.object?.name;
  return typeof objectName === 'string' && objectName.toLowerCase().includes(ROUTER_NAME_PART);
}

function isLocationAssignment(node: { left?: unknown }): boolean {
  const left = node.left as
    | { type?: string; property?: { name?: string }; object?: { type?: string; property?: { name?: string }; name?: string } }
    | undefined;
  if (left?.type !== NodeTypes.memberExpression) {
    return false;
  }
  if (left.property?.name !== MemberNames.href && left.property?.name !== MemberNames.pathname) {
    return false;
  }
  const object = left.object;
  if (object?.property?.name === MemberNames.location) {
    return true;
  }
  return typeof object?.name === 'string' && LOCATION_OBJECTS.has(object.name);
}

const rule: Rule.RuleModule = {
  meta: {
    type: RULE_CATEGORY,
    docs: { description: RuleDescriptions.componentNavigation },
    schema: [COMPONENT_NAVIGATION_OPTIONS_SCHEMA],
    messages: { [ComponentNavigationMessageIds.componentNavigation]: RuleMessages.componentNavigation },
  },

  create(context) {
    const options = (context.options[0] ?? {}) as {
      exemptMethods?: string[];
      redirectCallbacks?: string[];
    };
    const exemptMethods = new Set(options.exemptMethods ?? []);
    const redirectCallbacks = new Set(options.redirectCallbacks ?? REDIRECT_CALLBACKS);

    function check(node: WalkableNode): void {
      if (!enclosingComponent(node)) {
        return;
      }
      if (enclosingCallbackNames(node).some(name => redirectCallbacks.has(name))) {
        return;
      }
      const method = enclosingMethodName(node);
      if (method === null || exemptMethods.has(method)) {
        return;
      }
      context.report({ node: node as Node, messageId: ComponentNavigationMessageIds.componentNavigation, data: { method } });
    }

    return {
      CallExpression(node) {
        if (isRouterNavigation(node)) {
          check(node as WalkableNode);
        }
      },
      AssignmentExpression(node) {
        if (isLocationAssignment(node)) {
          check(node as WalkableNode);
        }
      },
    };
  },
};

export default rule;
