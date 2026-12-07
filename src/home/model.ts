import type { Reference, Translation } from '../bible/model';
import type { HistoryEntry } from '../bible/personal';
import type { StudyItem } from '../study/model';
function timestamp(value: string) { const parsed = Date.parse(value); return Number.isFinite(parsed) ? parsed : 0; }
export function recentChapters(history: readonly HistoryEntry[], translations: readonly Pick<Translation, 'id'>[], limit = 3): Reference[] {
  const installed = new Set(translations.map(item => item.id)), seen = new Set<string>();
  return [...history].sort((a, b) => timestamp(b.at) - timestamp(a.at)).filter(item => {
    const key = JSON.stringify([item.translationId, item.bookId, item.chapter]);
    if (!installed.has(item.translationId) || seen.has(key)) return false;
    seen.add(key); return true;
  }).slice(0, limit).map(({ translationId, bookId, chapter, offset }) => ({ translationId, bookId, chapter, ...(offset !== undefined ? { offset } : {}) }));
}
export function recentStudy(items: readonly StudyItem[], limit = 2) {
  return [...items].sort((a, b) => timestamp(b.updatedAt) - timestamp(a.updatedAt) || a.id.localeCompare(b.id)).slice(0, limit);
}
