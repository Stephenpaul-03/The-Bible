import { warmPaper } from '@/theme/warmPaper';
import type { ReaderPreferences } from './personal';

export function readerColors(preference: ReaderPreferences['theme'], systemScheme: string | null | undefined) {
  const dark = preference === 'system' ? systemScheme === 'dark' : preference === 'dark';
  if (preference === 'sepia') return { dark: false, background: '#F3EBDD', surface: '#F3EBDD', surfaceVariant: '#E7DCC9', onSurface: '#443A2C', onSurfaceVariant: '#443A2C', outlineVariant: '#B5A58D' };
  if (dark) return { dark: true, background: '#171717', surface: '#171717', surfaceVariant: '#303030', onSurface: '#EAEAEA', onSurfaceVariant: '#EAEAEA', outlineVariant: '#626262' };
  return { dark: false, ...warmPaper };
}
