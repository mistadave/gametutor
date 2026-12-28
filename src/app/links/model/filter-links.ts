import type { ParamMap, Params } from '@angular/router';

import { LINK_LANGUAGES, LINK_TYPES, LinkLanguage, LinkType, TutorialLink } from './link';

/** What the visitor asked for. It lives in the address and nowhere else. */
export interface LinkFilter {
  types: LinkType[];
  languages: LinkLanguage[];
}

export const NO_LINK_FILTER: LinkFilter = { types: [], languages: [] };

/** "Or" within types and within languages, "and" between the two. */
export const filterLinks = (links: TutorialLink[], { types, languages }: LinkFilter): TutorialLink[] =>
  links.filter(
    (link) =>
      (!types.length || types.includes(link.type)) && (!languages.length || languages.includes(link.language)),
  );

/** The types that at least one link has, and the selected ones. */
export const offeredTypes = (links: TutorialLink[], filter: LinkFilter): (typeof LINK_TYPES)[number][] => {
  const offered = new Set([...links.map((link) => link.type), ...filter.types]);
  return LINK_TYPES.filter((type) => offered.has(type.value));
};

/** The languages that at least one link has, and the selected ones. */
export const offeredLanguages = (
  links: TutorialLink[],
  filter: LinkFilter,
): (typeof LINK_LANGUAGES)[number][] => {
  const offered = new Set([...links.map((link) => link.language), ...filter.languages]);
  return LINK_LANGUAGES.filter((language) => offered.has(language.value));
};

// Only readLinkFilter and toLinkQueryParams know the names of the parameters.

/** Anyone can write an address, so only known values pass, in their fixed order. */
export const readLinkFilter = (params: ParamMap): LinkFilter => ({
  types: LINK_TYPES.map((type) => type.value).filter((value) => params.getAll('type').includes(value)),
  languages: LINK_LANGUAGES.map((language) => language.value).filter((value) =>
    params.getAll('language').includes(value),
  ),
});

/** The keys are in the order of the address. `null` takes a parameter out of it. */
export const toLinkQueryParams = ({ types, languages }: LinkFilter): Params => ({
  type: types.length ? types : null,
  language: languages.length ? languages : null,
});
