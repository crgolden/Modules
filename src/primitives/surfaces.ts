import { Directive } from '@angular/core';

const CARD_CLASS = 'rounded-md border border-t-(length:--card-rule) border-line bg-surface shadow-card';
const CARD_ACCENT_CLASS = 'rounded-md border border-t-(length:--card-rule) border-line border-t-accent bg-surface shadow-card';
const PAGE_CONTAINER_CLASS = 'mx-auto max-w-page px-6 max-sm:px-4';
const PAGE_SECTION_CLASS = 'pt-8 pb-12';

@Directive({
  selector: '[crgCard]',
  host: { class: CARD_CLASS },
})
export class CardDirective {}

@Directive({
  selector: '[crgCardAccent]',
  host: { class: CARD_ACCENT_CLASS },
})
export class CardAccentDirective {}

@Directive({
  selector: '[crgPageContainer]',
  host: { class: PAGE_CONTAINER_CLASS },
})
export class PageContainerDirective {}

@Directive({
  selector: '[crgPageSection]',
  host: { class: PAGE_SECTION_CLASS },
})
export class PageSectionDirective {}
