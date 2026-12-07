import type { BibleRepository } from './data/repository';
import type { BookSummary, Chapter, Reference } from './model';

export function createReadingCache(source: Pick<BibleRepository, 'books' | 'chapter'>, limit = 24) {
  const books = new Map<string, BookSummary[]>();
  const chapters = new Map<string, Chapter | null>();
  const bookRequests = new Map<string, Promise<BookSummary[]>>();
  const chapterRequests = new Map<string, Promise<Chapter | null>>();
  let generation = 0;
  const key = (r: Reference) => JSON.stringify([r.translationId, r.bookId, r.chapter]);
  function put<T>(cache: Map<string, T>, id: string, value: T, max: number) {
    cache.delete(id); cache.set(id, value);
    while (cache.size > max) cache.delete(cache.keys().next().value!);
  }
  const cache = {
    peekBooks: (id: string) => books.get(id),
    peekChapter: (r: Reference) => {
      const id = key(r), value = chapters.get(id);
      if (chapters.has(id)) put(chapters, id, value!, limit);
      return value;
    },
    books(id: string): Promise<BookSummary[]> {
      if (books.has(id)) return Promise.resolve(books.get(id)!);
      if (bookRequests.has(id)) return bookRequests.get(id)!;
      const epoch = generation;
      const request = source.books(id).then(value => { if (epoch === generation) put(books, id, value, 8); return value; }).finally(() => { if (bookRequests.get(id) === request) bookRequests.delete(id); });
      bookRequests.set(id, request); return request;
    },
    chapter(r: Reference): Promise<Chapter | null> {
      const id = key(r);
      if (chapters.has(id)) return Promise.resolve(cache.peekChapter(r)!);
      if (chapterRequests.has(id)) return chapterRequests.get(id)!;
      const epoch = generation;
      const request = source.chapter(r.translationId, r.bookId, r.chapter).then(value => { if (epoch === generation) put(chapters, id, value, limit); return value; }).finally(() => { if (chapterRequests.get(id) === request) chapterRequests.delete(id); });
      chapterRequests.set(id, request); return request;
    },
    prefetch(r: Reference) { void cache.chapter(r).catch(() => {}); },
    clear() { generation++; books.clear(); chapters.clear(); bookRequests.clear(); chapterRequests.clear(); },
  };
  return cache;
}
