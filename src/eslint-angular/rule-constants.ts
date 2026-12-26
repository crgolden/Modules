export const PLUGIN_NAME = '@crgolden/eslint-angular';

export const RuleNames = {
  noClickNavigation: 'no-click-navigation',
  noComponentNavigation: 'no-component-navigation',
  noComponentDataFetch: 'no-component-data-fetch',
} as const;

export const RULE_CATEGORY = 'problem';

export const METHOD_NAMES_SCHEMA = {
  type: 'array',
  items: { type: 'string' },
  uniqueItems: true,
} as const;

export const CLICK_NAVIGATION_OPTIONS_SCHEMA = {
  type: 'object',
  properties: { navigationMethods: METHOD_NAMES_SCHEMA },
  additionalProperties: false,
} as const;

export const COMPONENT_NAVIGATION_OPTIONS_SCHEMA = {
  type: 'object',
  properties: { exemptMethods: METHOD_NAMES_SCHEMA, redirectCallbacks: METHOD_NAMES_SCHEMA },
  additionalProperties: false,
} as const;

export const COMPONENT_DATA_FETCH_OPTIONS_SCHEMA = {
  type: 'object',
  properties: { exemptMethods: METHOD_NAMES_SCHEMA },
  additionalProperties: false,
} as const;

export const ClickNavigationMessageIds = {
  anchorWithoutHref: 'anchorWithoutHref',
  placeholderHref: 'placeholderHref',
  clickNavigation: 'clickNavigation',
} as const;

export const ComponentNavigationMessageIds = {
  componentNavigation: 'componentNavigation',
} as const;

export const ComponentDataFetchMessageIds = {
  initFetch: 'initFetch',
  initKick: 'initKick',
} as const;

export const RuleDescriptions = {
  clickNavigation: 'Angular: user-initiated navigation must be a routerLink or a real href, never a (click) handler (crgolden rule 15).',
  componentNavigation: 'Angular: a @Component must not navigate from a method body; user-initiated navigation is a link (crgolden rule 15).',
  componentDataFetch: 'Angular: a component must not fetch the data it needs to render; a route resolver supplies it (crgolden rule 16).',
} as const;

export const RuleMessages = {
  anchorWithoutHref: 'This <{{element}}> has a (click) handler but no href or routerLink, so it is not a real link: it cannot be hovered, bookmarked, opened in a new tab, or crawled. Give it routerLink (in-app) or href (outside the router), or use a <button> if it is not navigation. crgolden rule 15.',
  placeholderHref: 'This <{{element}}> uses a placeholder href and navigates from its (click) handler instead. Bind the real destination with routerLink so the browser owns the navigation. crgolden rule 15.',
  clickNavigation: '"{{handler}}" changes the URL from a (click) handler on <{{element}}>. Navigation must be a link: render an <a [routerLink]> so hover, bookmark, Ctrl-click and crawlers all work. crgolden rule 15.',
  componentNavigation: '"{{method}}" navigates from a @Component method body. If a user clicks something to get here, it must be an <a [routerLink]> instead so hover, bookmark, Ctrl-click and crawlers work. If this is a redirect with no clickable element (a form submit, a post-save redirect), name it in this rule\'s exemptMethods so the exception is declared rather than assumed. crgolden rule 15.',
  initFetch: 'This @Component fetches its own data on the init path ({{where}}). Data a component needs in order to render comes from a route resolver, so the route does not activate until it is in hand: no "Loading..." placeholder, a deep link that works, and browser-Back scroll restoration against a full-height page. Move the request into a resolver and read it from route.snapshot.data. crgolden rule 16.',
  initKick: 'This @Component kicks a request pipeline on the init path ({{where}}), which is an eager load by another name. The first payload comes from a route resolver; the pipeline stays for user-driven reloads. crgolden rule 16.',
} as const;
