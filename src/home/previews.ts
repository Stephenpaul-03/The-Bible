import type { BookSummary, Chapter, Reference } from '../bible/model';
export type HomePreview = { name: string; content: Chapter | null; error?: string };
export type PreviewSource = { books: (id: string) => Promise<BookSummary[]>; chapter: (reference: Reference) => Promise<Chapter | null> };
export const previewKey = (reference: Reference) => JSON.stringify([reference.translationId, reference.bookId, reference.chapter]);
export async function loadHomePreviews(references: Reference[], source: PreviewSource): Promise<Record<string, HomePreview>> {
  const unique = [...new Map(references.map(reference => [previewKey(reference), reference])).values()];
  const entries = await Promise.all(unique.map(async reference => {
    try {
      const [books, content] = await Promise.all([source.books(reference.translationId), source.chapter(reference)]);
      return [previewKey(reference), { name: books.find(book => book.id === reference.bookId)?.name ?? reference.bookId, content }] as const;
    } catch (error) {
      return [previewKey(reference), { name: reference.bookId, content: null, error: error instanceof Error ? error.message : String(error) }] as const;
    }
  }));
  return Object.fromEntries(entries);
}
