import type { Database } from '@core/database.types';
import type { IconName } from '@shared/ui/icon/icons';

export type LinkType = Database['public']['Enums']['link_type'];
export type LinkLanguage = Database['public']['Enums']['link_language'];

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
  removedAt: Date | null;
  removalReason: string | null;
}

export const LINK_TYPES: readonly { value: LinkType; label: string; icon: IconName }[] = [
  { value: 'video', label: 'Video', icon: 'box' },
  { value: 'article', label: 'Article', icon: 'box' },
  { value: 'wiki', label: 'Wiki', icon: 'box' },
  { value: 'forum', label: 'Forum', icon: 'box' },
  { value: 'tool', label: 'Tool', icon: 'box' },
  { value: 'other', label: 'Other', icon: 'box' },
];

export const LINK_LANGUAGES: readonly { value: LinkLanguage; label: string }[] = [
  { value: 'de', label: 'German' },
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'French' },
  { value: 'it', label: 'Italian' },
  { value: 'other', label: 'Other' },
];

export function domainOf(address: string): string {
  return '';
}

export function dayOf(date: Date): string {
  return '';
}
