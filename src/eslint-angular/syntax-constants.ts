export const NodeTypes = {
  callExpression: 'CallExpression',
  classDeclaration: 'ClassDeclaration',
  classExpression: 'ClassExpression',
  identifier: 'Identifier',
  memberExpression: 'MemberExpression',
  methodDefinition: 'MethodDefinition',
  propertyDefinition: 'PropertyDefinition',
  thisExpression: 'ThisExpression',
} as const;

export const NodeKeys = {
  parent: 'parent',
  callArguments: 'arguments',
} as const;

export const MemberNames = {
  classConstructor: 'constructor',
  href: 'href',
  location: 'location',
  next: 'next',
  pathname: 'pathname',
  route: 'route',
  subscribe: 'subscribe',
} as const;

export const COMPONENT_DECORATOR = 'Component';

export const ROUTER_NAME_PART = 'router';

export const CLICK_OUTPUT = 'click';

export const FIELD_INITIALIZER = 'a field initializer';
