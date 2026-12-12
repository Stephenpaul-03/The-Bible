import type React from 'react';
import type { MaterialCommunityIcons } from '@expo/vector-icons';
import entityOptions from './entityOptions.json';
// Keep older Bible-specific icons valid when restoring existing labels.
const legacyIcons = ['folder-outline', 'tag-outline', 'book-open-variant', 'cross', 'heart-outline', 'lightbulb-outline', 'leaf', 'star-outline', 'anchor', 'shield-outline', 'script-text-outline', 'hand-heart-outline', 'bookmark-outline', 'flower-outline', 'weather-sunny', 'compass-outline'];
export type LabelIcon = React.ComponentProps<typeof MaterialCommunityIcons>['name'];
export const labelIcons = [...new Set([...entityOptions.icons, ...legacyIcons])] as LabelIcon[];
export type LabelAppearance = { icon?: LabelIcon; color?: string };
export const labelColors: string[] = entityOptions.colors;
export function isLabelIcon(icon: unknown): icon is LabelIcon { return labelIcons.some(value => value === icon); }
export function isLabelColor(color: unknown): color is string { return typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color); }
export function labelIcon(label: LabelAppearance, group: 'collections' | 'tags'): LabelIcon { return isLabelIcon(label.icon) ? label.icon : group === 'collections' ? 'folder-outline' : 'tag-outline'; }
export function labelColor(label: LabelAppearance) { return isLabelColor(label.color) ? label.color : '#78A7CF'; }
