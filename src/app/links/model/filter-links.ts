import type { ParamMap, Params } from '@angular/router';

import { LINK_LANGUAGES, LINK_TYPES, LinkLanguage, LinkType, TutorialLink } from './link';

/** What the visitor asked for. It lives in the address and nowhere else. */
export interface LinkFilter {
  types: LinkType[];
  languages: LinkLanguage[];
}

export const NO_LINK_FILTER: LinkFilter = { types: [], languages: [] };

export const readLinkFilter = (_params: ParamMap): LinkFilter => NO_LINK_FILTER;

export const toLinkQueryParams = (_filter: LinkFilter): Params => ({});

export const filterLinks = (links: TutorialLink[], _filter: LinkFilter): TutorialLink[] => links;

export const offeredTypes = (_links: TutorialLink[], _filter: LinkFilter): (typeof LINK_TYPES)[number][] => [];

export const offeredLanguages = (
  _links: TutorialLink[],
  _filter: LinkFilter,
): (typeof LINK_LANGUAGES)[number][] => [];
