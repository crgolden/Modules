import noClickNavigation from './no-click-navigation';
import noComponentNavigation from './no-component-navigation';
import noComponentDataFetch from './no-component-data-fetch';
import { PLUGIN_NAME, RuleNames } from './rule-constants';

export { SUGGESTED_NAVIGATION_METHODS, handlerNameOf } from './no-click-navigation';
export { REDIRECT_CALLBACKS } from './no-component-navigation';
export { ClickNavigationMessageIds, ComponentDataFetchMessageIds, ComponentNavigationMessageIds, RuleNames } from './rule-constants';

export const rules = {
  [RuleNames.noClickNavigation]: noClickNavigation,
  [RuleNames.noComponentNavigation]: noComponentNavigation,
  [RuleNames.noComponentDataFetch]: noComponentDataFetch,
};

export const plugin = {
  meta: { name: PLUGIN_NAME },
  rules,
};

export default plugin;
