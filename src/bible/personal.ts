import { compactHomePreviews, type HomePreview } from '../home/previews';
import { restoreBibleIcons, type BibleIcon } from './bibleIcons';
import type { ReaderFont } from './readerFonts';
import type { Reference } from './model';
export type ReaderPreferences = {
  theme: 'system' | 'light' | 'dark' | 'amoled'; font: ReaderFont; size: number;
  lineSpacing: number; paragraphSpacing: number; verseNumbers: boolean; layout: 'paragraph' | 'verse';
  keepAwake: boolean; brightness: number | null;
};
export type HistoryEntry = Reference & { at: string };
export type PersonalData = { homePreviews?: Record<string, HomePreview>; version: 1; translationIcons: Record<string, BibleIcon>; defaultTranslation: string | null; preferences: ReaderPreferences; lastRead: Reference | null; history: HistoryEntry[] };
export const defaultPreferences: ReaderPreferences = { theme: 'system', font: 'serif', size: 20, lineSpacing: 1.65, paragraphSpacing: 18, verseNumbers: true, layout: 'paragraph', keepAwake: false, brightness: null };
export const defaultPersonal: PersonalData = { version: 1, translationIcons: {}, defaultTranslation: null, preferences: defaultPreferences, lastRead: null, history: [] };
export function isReference(value: unknown): value is Reference {
  if (!value || typeof value !== 'object') return false;
  const r = value as Reference;
  return typeof r.translationId === 'string' && typeof r.bookId === 'string' && Number.isSafeInteger(r.chapter) && r.chapter > 0 && (r.offset === undefined || (Number.isFinite(r.offset) && r.offset >= 0));
}
export function restorePersonal(source: string | null): PersonalData {
  if (!source) return { ...defaultPersonal };
  const parsed = JSON.parse(source) as Partial<PersonalData>;
  if (parsed.version !== 1) throw new Error('Unsupported personal data version.');
  const p = parsed.preferences ?? defaultPreferences;
  return {
    version: 1, translationIcons: restoreBibleIcons(parsed.translationIcons), defaultTranslation: typeof parsed.defaultTranslation === 'string' ? parsed.defaultTranslation : null,
    preferences: {
      theme: (p.theme as string) === 'sepia' ? 'light' : ['system', 'light', 'dark', 'amoled'].includes(p.theme) ? p.theme : 'system', font: (p.font as string) === 'sans' ? 'system' : ['serif', 'system', 'classic', 'mono'].includes(p.font) ? p.font : 'serif',
      size: Number.isFinite(p.size) ? Math.max(14, Math.min(36, p.size)) : 20,
      lineSpacing: Number.isFinite(p.lineSpacing) ? Math.max(1.2, Math.min(2.2, p.lineSpacing)) : 1.65,
      paragraphSpacing: Number.isFinite(p.paragraphSpacing) ? Math.max(0, Math.min(40, p.paragraphSpacing)) : 18,
      verseNumbers: typeof p.verseNumbers === 'boolean' ? p.verseNumbers : true,
      layout: p.layout === 'verse' ? 'verse' : 'paragraph', keepAwake: p.keepAwake === true,
      brightness: typeof p.brightness === 'number' && Number.isFinite(p.brightness) ? Math.max(0.05, Math.min(1, p.brightness)) : null,
    },
    homePreviews: parsed.homePreviews && typeof parsed.homePreviews === 'object' ? compactHomePreviews(parsed.homePreviews) : {},
    lastRead: isReference(parsed.lastRead) ? parsed.lastRead : null,
    history: Array.isArray(parsed.history) ? parsed.history.filter(h => isReference(h) && typeof h.at === 'string').slice(0, 200) : [],
  };
}
export function recordReading(data: PersonalData, reference: Reference): PersonalData {
  const same = (r: Reference) => r.translationId === reference.translationId && r.bookId === reference.bookId && r.chapter === reference.chapter;
  const current = data.history.find(same);
  return { ...data, lastRead: reference, history: [{ ...reference, at: data.lastRead && same(data.lastRead) && current ? current.at : new Date().toISOString() }, ...data.history.filter(h => !same(h))].slice(0, 200) };
}

/** Clearing Resume leaves recent chapter history and reading preferences intact. */
export function clearReadingResume(data: PersonalData): PersonalData { return { ...data, lastRead: null }; }

export function selectTranslation(data: PersonalData, id: string | null): PersonalData {
  return id === data.defaultTranslation ? data : { ...clearReadingResume(data), defaultTranslation: id };
}
