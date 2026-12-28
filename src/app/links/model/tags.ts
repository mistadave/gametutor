export const MAX_TAGS = 5;
export const MAX_TAG_LENGTH = 30;

/** Split at commas, trimmed, inner spaces collapsed, lower case, empty and repeated ones dropped. */
export function parseTags(text: string): string[] {
  // As the database cleans them, so that the form counts what would be stored.
  const tags = text
    .split(',')
    .map((tag) => tag.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase())
    .filter((tag) => tag !== '');
  return [...new Set(tags)];
}

/** The tags in use that fit what is being typed, at most 8. */
export function suggestTags(text: string, inUse: readonly string[]): string[] {
  return [];
}

/** The field with the tag in place of the part after the last comma. */
export function takeTag(text: string, tag: string): string {
  return text;
}
