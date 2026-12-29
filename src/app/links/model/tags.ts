export const MAX_TAGS = 5;
export const MAX_TAG_LENGTH = 30;
const MAX_SUGGESTIONS = 8;

/** Split at commas, trimmed, inner spaces collapsed, lower case, empty and repeated ones dropped. */
export function parseTags(text: string): string[] {
  // As the database cleans them, so that the form counts what would be stored.
  const tags = text
    .split(',')
    .map((tag) => tag.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase())
    .filter((tag) => tag !== '');
  return [...new Set(tags)];
}

/** Where the tag that is being typed begins: after the last comma. */
const typedAt = (text: string) => text.lastIndexOf(',') + 1;

/** The tags in use that fit what is being typed, at most 8. */
export function suggestTags(text: string, inUse: readonly string[]): string[] {
  const at = typedAt(text);
  // Counted up to the last comma, so that the fifth tag can still be completed.
  if (parseTags(text.slice(0, at)).length >= MAX_TAGS) return [];
  const start = parseTags(text.slice(at))[0] ?? '';
  const entered = new Set(parseTags(text));
  return inUse.filter((tag) => tag.startsWith(start) && !entered.has(tag)).slice(0, MAX_SUGGESTIONS);
}

/** The field with the tag in place of the part after the last comma. */
export function takeTag(text: string, tag: string): string {
  const before = text.slice(0, typedAt(text)).trimEnd();
  return `${before}${before && ' '}${tag}, `;
}
