import type React from 'react';
import type { MaterialCommunityIcons } from '@expo/vector-icons';
export const labelIcons = ['folder-outline', 'tag-outline', 'book-open-variant', 'cross', 'heart-outline', 'lightbulb-outline', 'leaf', 'star-outline', 'anchor', 'shield-outline', 'script-text-outline', 'hand-heart-outline', 'bookmark-outline', 'flower-outline', 'weather-sunny', 'compass-outline'] as const satisfies readonly React.ComponentProps<typeof MaterialCommunityIcons>['name'][];
export type LabelIcon = typeof labelIcons[number];
export type LabelAppearance = { icon?: LabelIcon; color?: string };
export const labelColors = ['#78A7CF', '#B49ACD', '#DB9868', '#84BFA1', '#E9BD58', '#DC9EAA', '#42B5AE', '#A9ADB8'] as const;
export function isLabelIcon(icon: unknown): icon is LabelIcon { return labelIcons.some(value => value === icon); }
export function isLabelColor(color: unknown): color is string { return typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color); }
export function labelIcon(label: LabelAppearance, group: 'collections' | 'tags'): LabelIcon { return isLabelIcon(label.icon) ? label.icon : group === 'collections' ? 'folder-outline' : 'tag-outline'; }
export function labelColor(label: LabelAppearance) { return isLabelColor(label.color) ? label.color : labelColors[0]; }
