import type { Database } from '@core/database.types';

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

export const LINK_TYPES: readonly { value: LinkType; label: string }[] = [
  { value: 'video', label: 'Video' },
  { value: 'article', label: 'Article' },
  { value: 'wiki', label: 'Wiki' },
  { value: 'forum', label: 'Forum' },
  { value: 'tool', label: 'Tool' },
  { value: 'other', label: 'Other' },
];

export const LINK_LANGUAGES: readonly { value: LinkLanguage; label: string }[] = [
  { value: 'de', label: 'German' },
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'French' },
  { value: 'it', label: 'Italian' },
  { value: 'other', label: 'Other' },
];
