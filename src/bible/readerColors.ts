import { warmPaper } from '@/theme/warmPaper';
import type { ReaderPreferences } from './personal';

export function readerColors(preference: ReaderPreferences['theme'], systemScheme: string | null | undefined) {
  const dark = preference === 'system' ? systemScheme === 'dark' : preference === 'dark';
  if (preference === 'amoled') return { dark: true, background: '#000000', surface: '#000000', surfaceVariant: '#181818', onSurface: '#EAEAEA', onSurfaceVariant: '#C4C4C4', outlineVariant: '#303030' };
  if (dark) return { dark: true, background: '#171717', surface: '#171717', surfaceVariant: '#303030', onSurface: '#EAEAEA', onSurfaceVariant: '#EAEAEA', outlineVariant: '#626262' };
  return { dark: false, ...warmPaper };
}
