import { utf8Length } from './encoding';
export type Annotation = { kind: 'footnote' | 'crossReference'; text: string };
export type Verse = { number: string; text: string; paragraph?: boolean; heading?: string; annotations?: Annotation[] };
export type Chapter = { number: number; verses: Verse[] };
export type BibleBook = { id: string; name: string; section: string; chapters: Chapter[] };
export type Bible = { format: 'the-bible'; version: 1; id: string; name: string; abbreviation: string; language: string; canon: string; versification: string; license?: string; books: BibleBook[] };
export type Translation = Omit<Bible, 'books'> & { bytes: number; bookCount: number; chapterCount: number; verseCount: number };
export type Reference = { translationId: string; bookId: string; chapter: number; verse?: string; offset?: number };
export type BookSummary = Omit<BibleBook, 'chapters'> & { chapters: number[] };
export type SearchResult = Reference & { text: string };
export type ImportPreview = { bible: Bible; warnings: string[]; fingerprint: string };
export function summarize(bible: Bible): Translation {
  const { books, ...metadata } = bible;
  return { ...metadata, bytes: utf8Length(JSON.stringify(bible)), bookCount: books.length,
    chapterCount: books.reduce((n, b) => n + b.chapters.length, 0), verseCount: books.reduce((n, b) => n + b.chapters.reduce((m, c) => m + c.verses.length, 0), 0) };
}
export function adjacent(books: BookSummary[], reference: Reference, direction: -1 | 1): Reference | null {
  const bi = books.findIndex(b => b.id === reference.bookId);
  const book = books[bi];
  if (!book) return null;
  const ci = book.chapters.indexOf(reference.chapter);
  if (ci < 0) return null;
  const chapter = book.chapters[ci + direction];
  if (chapter !== undefined) return { translationId: reference.translationId, bookId: book.id, chapter };
  const neighbor = books[bi + direction];
  return neighbor ? { translationId: reference.translationId, bookId: neighbor.id, chapter: neighbor.chapters[direction === 1 ? 0 : neighbor.chapters.length - 1] } : null;
}
export function mapReference(books: BookSummary[], reference: Reference, translationId: string): Reference | null {
  const book = books.find(b => b.id === reference.bookId);
  return book?.chapters.includes(reference.chapter) ? { ...reference, translationId, offset: 0 } : null;
}
