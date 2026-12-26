import type { Rule } from 'eslint';
import type { Node } from 'estree';
import { COMPONENT_DATA_FETCH_OPTIONS_SCHEMA, ComponentDataFetchMessageIds, RULE_CATEGORY, RuleDescriptions, RuleMessages } from './rule-constants';
import { COMPONENT_DECORATOR, FIELD_INITIALIZER, MemberNames, NodeKeys, NodeTypes } from './syntax-constants';

type AnyNode = Node & { parent?: AnyNode | null; [key: string]: unknown };

type ComponentDataFetchMessageId = (typeof ComponentDataFetchMessageIds)[keyof typeof ComponentDataFetchMessageIds];

const FETCH_TERMINATORS: ReadonlySet<string> = new Set(['subscribe']);
const FETCH_FUNCTIONS: ReadonlySet<string> = new Set(['firstValueFrom', 'lastValueFrom', 'toSignal']);
const INIT_METHODS = ['ngOnInit', 'constructor'];

const CLOSURE_TYPES: ReadonlySet<string> = new Set(['ArrowFunctionExpression', 'FunctionExpression', 'FunctionDeclaration']);

function isComponentClass(node: AnyNode): boolean {
  const decorators = node.decorators as { expression?: { callee?: { name?: string } } }[] | undefined;
  return (decorators ?? []).some(d => d.expression?.callee?.name === COMPONENT_DECORATOR);
}

function isSubscribeCall(node: AnyNode): boolean {
  if (node.type !== NodeTypes.callExpression) {
    return false;
  }
  const callee = node.callee as AnyNode | undefined;
  return callee?.type === NodeTypes.memberExpression
    && (callee.property as unknown as { name?: string })?.name === MemberNames.subscribe;
}

function subscriptionEmitsAtInit(node: AnyNode): boolean {
  return isSubscribeCall(node)
    && (chainProducesRequest(node.callee as AnyNode | undefined) || routeStreamSubscribe(node));
}

function childNodesByKey(node: AnyNode): [string, AnyNode][] {
  const entries: [string, AnyNode][] = [];
  for (const key of Object.keys(node)) {
    if (key === NodeKeys.parent) {
      continue;
    }
    const value = node[key];
    const children = Array.isArray(value) ? value : [value];
    for (const child of children) {
      const candidate = child as AnyNode | null;
      if (candidate && typeof candidate.type === 'string') {
        entries.push([key, candidate]);
      }
    }
  }
  return entries;
}

function walkInitPath(node: AnyNode | null | undefined, visit: (n: AnyNode) => void): void {
  if (!node || typeof node.type !== 'string') {
    return;
  }
  visit(node);
  const descendIntoHandler = subscriptionEmitsAtInit(node);
  for (const [key, candidate] of childNodesByKey(node)) {
    const isClosure = CLOSURE_TYPES.has(candidate.type);
    if (isClosure && !(descendIntoHandler && key === NodeKeys.callArguments)) {
      continue;
    }
    walkInitPath(candidate, visit);
  }
}

const OPERATOR_CALLS: ReadonlySet<string> = new Set(['pipe', 'subscribe']);

function chainProducesRequest(callee: AnyNode | undefined): boolean {
  let current: AnyNode | undefined = callee;
  while (current) {
    if (current.type === NodeTypes.callExpression) {
      const inner = current.callee as AnyNode | undefined;
      const property = inner?.type === NodeTypes.memberExpression
        ? (inner.property as unknown as { name?: string })?.name
        : undefined;
      if (!property || !OPERATOR_CALLS.has(property)) {
        return true;
      }
      current = (inner as AnyNode).object as AnyNode;
      continue;
    }
    if (current.type === NodeTypes.memberExpression) {
      current = current.object as AnyNode;
      continue;
    }
    return false;
  }
  return false;
}

function calleeName(node: AnyNode): string | null {
  const callee = node.callee as AnyNode | undefined;
  if (!callee) {
    return null;
  }
  if (callee.type === NodeTypes.identifier) {
    return (callee as unknown as { name: string }).name;
  }
  if (callee.type === NodeTypes.memberExpression) {
    const property = callee.property as unknown as { name?: string };
    return property?.name ?? null;
  }
  return null;
}

function isEagerFetch(node: AnyNode): boolean {
  if (node.type !== NodeTypes.callExpression) {
    return false;
  }
  const name = calleeName(node);
  if (name && FETCH_FUNCTIONS.has(name)) {
    return chainProducesRequest(((node.arguments as AnyNode[]) ?? [])[0]);
  }
  if (name && FETCH_TERMINATORS.has(name)) {
    return chainProducesRequest(node.callee as AnyNode);
  }
  return false;
}

function isPipelineKick(node: AnyNode): boolean {
  if (node.type !== NodeTypes.callExpression || calleeName(node) !== MemberNames.next) {
    return false;
  }
  const callee = node.callee as AnyNode;
  const object = callee.object as AnyNode | undefined;
  return object?.type === NodeTypes.memberExpression
    && (object.object as AnyNode | undefined)?.type === NodeTypes.thisExpression;
}

const ROUTE_STREAMS: ReadonlySet<string> = new Set(['queryParams', 'params', 'paramMap', 'queryParamMap', 'data', 'fragment']);

function walkIncludingClosures(node: AnyNode | null | undefined, visit: (n: AnyNode) => void): void {
  if (!node || typeof node.type !== 'string') {
    return;
  }
  visit(node);
  for (const key of Object.keys(node)) {
    if (key === NodeKeys.parent) {
      continue;
    }
    const value = node[key];
    for (const child of (Array.isArray(value) ? value : [value])) {
      const candidate = child as AnyNode | null;
      if (candidate && typeof candidate.type === 'string') {
        walkIncludingClosures(candidate, visit);
      }
    }
  }
}

function routeStreamSubscribe(node: AnyNode): boolean {
  if (node.type !== NodeTypes.callExpression || calleeName(node) !== MemberNames.subscribe) {
    return false;
  }
  let current = (node.callee as AnyNode).object as AnyNode | undefined;
  while (current) {
    if (current.type === NodeTypes.callExpression) {
      current = ((current.callee as AnyNode)?.object) as AnyNode | undefined;
      continue;
    }
    if (current.type === NodeTypes.memberExpression) {
      const property = (current.property as unknown as { name?: string })?.name;
      const object = current.object as AnyNode | undefined;
      if (property && ROUTE_STREAMS.has(property)
        && object?.type === NodeTypes.memberExpression
        && ((object.property as unknown as { name?: string })?.name === MemberNames.route)) {
        return true;
      }
      current = object;
      continue;
    }
    return false;
  }
  return false;
}

function selfCallNames(body: AnyNode): string[] {
  const names: string[] = [];
  walkInitPath(body, node => {
    if (node.type !== NodeTypes.callExpression) {
      return;
    }
    const callee = node.callee as AnyNode | undefined;
    if (callee?.type === NodeTypes.memberExpression
      && (callee.object as AnyNode | undefined)?.type === NodeTypes.thisExpression) {
      const property = callee.property as unknown as { name?: string };
      if (property?.name) {
        names.push(property.name);
      }
    }
  });
  return names;
}

function bodyFetches(body: AnyNode | null | undefined): boolean {
  let found = false;
  walkInitPath(body, node => {
    if (isEagerFetch(node)) {
      found = true;
    }
  });
  return found;
}

function classMethodBody(classBody: AnyNode, name: string): AnyNode | null {
  const members = (classBody.body ?? []) as AnyNode[];
  for (const member of members) {
    if (member.type !== NodeTypes.methodDefinition) {
      continue;
    }
    const key = member.key as unknown as { name?: string };
    if (key?.name === name || (name === MemberNames.classConstructor && member.kind === MemberNames.classConstructor)) {
      return (member.value as AnyNode)?.body as AnyNode;
    }
  }
  return null;
}

function callsFetchingMethod(node: AnyNode, classBody: AnyNode): boolean {
  if (node.type !== NodeTypes.callExpression) {
    return false;
  }
  const callee = node.callee as AnyNode | undefined;
  if (callee?.type !== NodeTypes.memberExpression || (callee.object as AnyNode | undefined)?.type !== NodeTypes.thisExpression) {
    return false;
  }
  const named = (callee.property as unknown as { name?: string })?.name;
  return named ? bodyFetches(classMethodBody(classBody, named)) : false;
}

function routeStreamHandlerLoads(subscription: AnyNode, classBody: AnyNode): boolean {
  let handlerLoads = false;
  for (const arg of (subscription.arguments as AnyNode[]) ?? []) {
    walkIncludingClosures(arg, deep => {
      if (isEagerFetch(deep) || isPipelineKick(deep) || callsFetchingMethod(deep, classBody)) {
        handlerLoads = true;
      }
    });
  }
  return handlerLoads;
}

function initPathBodies(classBody: AnyNode): { where: string; body: AnyNode | null }[] {
  const members = (classBody.body ?? []) as AnyNode[];
  const checked: { where: string; body: AnyNode | null }[] = [];
  for (const name of INIT_METHODS) {
    checked.push({ where: name, body: classMethodBody(classBody, name) });
  }
  for (const member of members) {
    if (member.type === NodeTypes.propertyDefinition && member.value) {
      checked.push({ where: FIELD_INITIALIZER, body: member.value as AnyNode });
    }
  }
  return checked;
}

const rule: Rule.RuleModule = {
  meta: {
    type: RULE_CATEGORY,
    docs: { description: RuleDescriptions.componentDataFetch },
    schema: [COMPONENT_DATA_FETCH_OPTIONS_SCHEMA],
    messages: {
      [ComponentDataFetchMessageIds.initFetch]: RuleMessages.initFetch,
      [ComponentDataFetchMessageIds.initKick]: RuleMessages.initKick,
    },
  },

  create(context) {
    const options = (context.options[0] ?? {}) as { exemptMethods?: string[] };
    const exemptMethods = new Set(options.exemptMethods ?? []);

    function report(node: AnyNode, where: string, messageId: ComponentDataFetchMessageId): void {
      context.report({ node: node as Node, messageId, data: { where } });
    }

    return {
      ClassDeclaration(node) {
        const cls = node as unknown as AnyNode;
        if (!isComponentClass(cls)) {
          return;
        }
        const classBody = cls.body as AnyNode;

        for (const { where, body } of initPathBodies(classBody)) {
          if (!body) {
            continue;
          }
          walkInitPath(body, inner => {
            if (isEagerFetch(inner)) {
              report(inner, where, ComponentDataFetchMessageIds.initFetch);
            } else if (isPipelineKick(inner)) {
              report(inner, where, ComponentDataFetchMessageIds.initKick);
            } else if (routeStreamSubscribe(inner) && routeStreamHandlerLoads(inner, classBody)) {
              report(inner, `${where} -> an ActivatedRoute stream`, ComponentDataFetchMessageIds.initFetch);
            }
          });

          for (const name of selfCallNames(body)) {
            if (exemptMethods.has(name)) {
              continue;
            }
            if (bodyFetches(classMethodBody(classBody, name))) {
              report(body, `${where} -> ${name}()`, ComponentDataFetchMessageIds.initFetch);
            }
          }
        }
      },
    };
  },
};

export default rule;
