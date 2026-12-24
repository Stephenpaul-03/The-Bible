import type { BibleRepository } from '../bible/data/repository';
import type { Translation } from '../bible/model';
import type { StudyItem } from './model';
export type PassageIssue = 'missingBible' | 'missingBook' | 'missingChapter' | 'missingVerse' | 'readError';
export type StudyPassage = { item: StudyItem; issue: PassageIssue | null; bibleName: string };
type Reader = Pick<BibleRepository, 'books' | 'chapter'>;
/** Resolve against the selected translation without modifying the saved source or note body. */
export async function resolveStudyPassage(source: StudyItem, target: Translation | undefined, reader: Reader): Promise<StudyPassage> {
  const item: StudyItem = { ...source, reference: { ...source.reference, translationId: target?.id ?? source.reference.translationId, offset: 0 },
    text: '', translation: target?.abbreviation ?? source.translation };
  const bibleName = target?.name ?? source.translation;
  if (!target) return { item, issue: 'missingBible', bibleName };
  try {
    const books = await reader.books(target.id), book = books.find(book => book.id === source.reference.bookId);
    if (!book) return { item, issue: 'missingBook', bibleName };
    item.bookName = book.name; item.bookOrder = books.indexOf(book);
    if (!book.chapters.includes(source.reference.chapter)) return { item, issue: 'missingChapter', bibleName };
    const chapter = await reader.chapter(target.id, book.id, source.reference.chapter);
    if (!chapter) return { item, issue: 'missingChapter', bibleName };
    const verse = chapter.verses.find(verse => verse.number === source.reference.verse);
    if (!verse) return { item, issue: 'missingVerse', bibleName };
    item.text = verse.text;
    return { item, issue: null, bibleName };
  } catch { return { item, issue: 'readError', bibleName }; }
}
export async function findStudyBible(source: StudyItem, translations: Translation[], excludedId: string | null, reader: Reader): Promise<StudyPassage | null> {
  const candidates = translations.filter(bible => bible.id !== excludedId).sort((a, b) => Number(b.id === source.reference.translationId) - Number(a.id === source.reference.translationId));
  for (const bible of candidates) {
    const result = await resolveStudyPassage(source, bible, reader);
    if (!result.issue) return result;
  }
  return null;
}
