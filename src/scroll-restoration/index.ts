const RESTORED_BY_BROWSER = 'auto';
const RESTORED_BY_ROUTER = 'manual';

export const ScrollRestorationModes = {
  auto: RESTORED_BY_BROWSER,
  manual: RESTORED_BY_ROUTER,
} as const;

export const BEFORE_UNLOAD_EVENT = 'beforeunload';

export interface LeavableWindow {
  readonly history: { scrollRestoration: ScrollRestoration };
  addEventListener(type: typeof BEFORE_UNLOAD_EVENT, listener: () => void): void;
}

export function handScrollRestorationToTheBrowserOnLeave(
  documentWindow: LeavableWindow,
  onEveryNavigationStart: (reclaim: () => void) => void,
): void {
  documentWindow.addEventListener(BEFORE_UNLOAD_EVENT, () => {
    documentWindow.history.scrollRestoration = ScrollRestorationModes.auto;
  });
  onEveryNavigationStart(() => {
    documentWindow.history.scrollRestoration = ScrollRestorationModes.manual;
  });
}
