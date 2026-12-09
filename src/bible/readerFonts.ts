import { Platform } from 'react-native';

export const readerFonts = [
  { id: 'serif', label: 'Lora', family: 'Lora' },
  { id: 'sans', label: 'Figtree', family: 'Figtree-400' },
  { id: 'system', label: 'System', family: Platform.select({ ios: 'System', android: 'sans-serif', default: 'sans-serif' }) },
  { id: 'classic', label: 'Classic Serif', family: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' }) },
  { id: 'mono', label: 'Monospace', family: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }) },
] as const;
export type ReaderFont = typeof readerFonts[number]['id'];
export function readerFontFamily(font: ReaderFont) { return readerFonts.find(item => item.id === font)?.family ?? 'Lora'; }
