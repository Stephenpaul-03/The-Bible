import type React from 'react';
import type { MaterialCommunityIcons } from '@expo/vector-icons';
type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];
export const bibleIconChoices = [
  { icon: 'book-cross', label: 'Bible' }, { icon: 'book-open-variant', label: 'Open Book' },
  { icon: 'book-outline', label: 'Book' }, { icon: 'cross', label: 'Cross' },
  { icon: 'leaf', label: 'Leaf' }, { icon: 'sprout', label: 'Growth' },
  { icon: 'white-balance-sunny', label: 'Light' }, { icon: 'star-outline', label: 'Star' },
  { icon: 'heart-outline', label: 'Heart' }, { icon: 'anchor', label: 'Anchor' },
  { icon: 'shield-cross-outline', label: 'Shield' }, { icon: 'script-text-outline', label: 'Scroll' },
  { icon: 'book-education-outline', label: 'Study' }, { icon: 'bookshelf', label: 'Library' },
  { icon: 'church', label: 'Church' }, { icon: 'earth', label: 'World' },
  { icon: 'crown-outline', label: 'Kingdom' }, { icon: 'fire', label: 'Flame' },
  { icon: 'music-note-outline', label: 'Psalms' }, { icon: 'hands-pray', label: 'Prayer' },
  { icon: 'flower-outline', label: 'Flower' }, { icon: 'lighthouse-on', label: 'Beacon' },
  { icon: 'weather-night', label: 'Night' }, { icon: 'creation', label: 'Creation' },
] as const satisfies readonly { icon: IconName; label: string }[];
export type BibleIcon = typeof bibleIconChoices[number]['icon'];
export function isBibleIcon(value: unknown): value is BibleIcon {
  return bibleIconChoices.some(choice => choice.icon === value);
}
export function assignBibleIcons(ids: readonly string[], saved: Record<string, BibleIcon>): Record<string, BibleIcon> {
  const used = new Set(ids.filter(id => Object.hasOwn(saved, id)).map(id => saved[id]));
  const assigned: [string, BibleIcon][] = [];
  for (const [index, id] of ids.entries()) {
    if (Object.hasOwn(saved, id)) continue;
    const icon = bibleIconChoices.find(choice => !used.has(choice.icon))?.icon ?? bibleIconChoices[index % bibleIconChoices.length].icon;
    assigned.push([id, icon]);
    used.add(icon);
  }
  return assigned.length ? { ...saved, ...Object.fromEntries(assigned) } : saved;
}
export function restoreBibleIcons(value: unknown): Record<string, BibleIcon> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, BibleIcon] => isBibleIcon(entry[1])));
}
