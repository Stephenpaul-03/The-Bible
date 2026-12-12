import type { Reference, Translation } from '../bible/model';
import type { HistoryEntry, PersonalData } from '../bible/personal';
import type { StudyItem } from '../study/model';
function timestamp(value: string) { const parsed = Date.parse(value); return Number.isFinite(parsed) ? parsed : 0; }
/** History is grouped by passage; recent cards open in the selected installed Bible. */
export function recentChapters(history: readonly HistoryEntry[], translations: readonly Pick<Translation, 'id'>[], limit = 3, preferredTranslation?: string | null): Reference[] {
  const installed = new Set(translations.map(item => item.id)), seen = new Set<string>();
  const translationId = preferredTranslation && installed.has(preferredTranslation) ? preferredTranslation : translations[0]?.id;
  if (!translationId) return [];
  return [...history].sort((a, b) => timestamp(b.at) - timestamp(a.at)).filter(item => {
    const key = JSON.stringify([item.bookId, item.chapter]);
    if (seen.has(key)) return false;
    seen.add(key); return true;
  }).slice(0, limit).map(({ translationId: previous, bookId, chapter, offset }) => ({ translationId, bookId, chapter, ...(offset !== undefined && previous === translationId ? { offset } : {}) }));
}
export function recentStudy(items: readonly StudyItem[], limit = 2) {
  return [...items].sort((a, b) => timestamp(b.updatedAt) - timestamp(a.updatedAt) || a.id.localeCompare(b.id)).slice(0, limit);
}

/** A dismissed Resume keeps the Home card in its verse-and-CTA state. */
export function homeReading(data: Pick<PersonalData, 'lastRead'>, translations: readonly Pick<Translation, 'id'>[]): Reference | null {
  return data.lastRead && translations.some(item => item.id === data.lastRead?.translationId) ? data.lastRead : null;
}
