import type { Database } from '@core/database.types';
import type { IconName } from '@shared/ui/icon/icons';

export type LinkType = Database['public']['Enums']['link_type'];
export type LinkLanguage = Database['public']['Enums']['link_language'];
export type ReportReason = Database['public']['Enums']['report_reason'];

export interface TutorialLink {
  id: string;
  url: string;
  title: string;
  type: LinkType;
  language: LinkLanguage;
  tags: string[];
  description: string;
  pseudonym: string | null;
  createdAt: Date;
  upvotes: number;
  /** Present only when the current reader can vote on this link. */
  voted?: boolean;
  removedAt: Date | null;
  removalReason: string | null;
}

/** A link of the person who reads, with the game it belongs to. */
export interface OwnLink extends TutorialLink {
  game: { slug: string; name: string };
}

export const LINK_TYPES: readonly { value: LinkType; label: string; icon: IconName }[] = [
  { value: 'video', label: 'Video', icon: 'video' },
  { value: 'article', label: 'Article', icon: 'article' },
  { value: 'wiki', label: 'Wiki', icon: 'book-open' },
  { value: 'forum', label: 'Forum', icon: 'message' },
  { value: 'tool', label: 'Tool', icon: 'tool-case' },
  { value: 'other', label: 'Other', icon: 'link' },
];

export const LINK_LANGUAGES: readonly { value: LinkLanguage; label: string }[] = [
  { value: 'de', label: 'German' },
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'French' },
  { value: 'it', label: 'Italian' },
  { value: 'other', label: 'Other' },
];

/** Why a member reports a link, in the order of the form. */
export const REPORT_REASONS: readonly { value: ReportReason; label: string }[] = [
  { value: 'broken', label: 'Broken link' },
  { value: 'wrong_game', label: 'Wrong game' },
  { value: 'spam', label: 'Spam' },
  { value: 'breaks_guidelines', label: 'Breaks guidelines' },
  { value: 'other', label: 'Other' },
];

/** The host as the browser reads the address, without a leading "www.". */
export function domainOf(address: string): string {
  try {
    return new URL(address).hostname.replace(/^www\./, '');
  } catch {
    // The database takes a few addresses that the browser cannot read.
    return address;
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "28 Dec 2026" in the browser's time zone. Not DatePipe, which adds 12 kB to the initial bundle. */
export function dayOf(date: Date): string {
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}
