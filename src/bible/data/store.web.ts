import { lastBibleError, type BibleRepository } from './repository';
import { summarize, type BookSummary, type Chapter, type Translation } from '../model';
type StoredTranslation = { id: string; fingerprint: string; metadata: Translation };
type StoredBook = BookSummary & { translationId: string; position: number };
type StoredChapter = Chapter & { translationId: string; bookId: string };
const stores = ['translations', 'books', 'chapters'];
let opening: Promise<IDBDatabase> | undefined;
function open() {
  if (!opening) opening = new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('the-bible-scripture', 1);
    req.onupgradeneeded = () => {
      const translations = req.result.createObjectStore('translations', { keyPath: 'id' });
      translations.createIndex('fingerprint', 'fingerprint', { unique: true });
      const books = req.result.createObjectStore('books', { keyPath: ['translationId', 'id'] });
      books.createIndex('translationId', 'translationId');
      const chapters = req.result.createObjectStore('chapters', { keyPath: ['translationId', 'bookId', 'number'] });
      chapters.createIndex('translationId', 'translationId');
    };
    req.onsuccess = () => { req.result.onversionchange = () => { req.result.close(); opening = undefined; }; resolve(req.result); };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('Close other Bible tabs to update storage.'));
  }).catch(error => { opening = undefined; throw error; });
  return opening;
}
async function transaction<T>(mode: IDBTransactionMode, run: (tx: IDBTransaction, result: (value: T) => void) => void): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(stores, mode); let value: T;
    tx.oncomplete = () => resolve(value); tx.onerror = event => reject((event.target as IDBRequest).error ?? tx.error ?? new Error('Storage write failed. Check available browser storage.')); tx.onabort = () => reject(tx.error ?? new Error('Storage operation was cancelled.'));
    try { run(tx, next => { value = next; }); } catch (error) { tx.abort(); reject(error); }
  });
}
function read<T>(store: string, key?: IDBValidKey, index?: string): Promise<T> {
  return transaction<T>('readonly', (tx, done) => {
    const source = index ? tx.objectStore(store).index(index) : tx.objectStore(store);
    const req = index || key === undefined ? source.getAll(key) : source.get(key);
    req.onsuccess = () => done(req.result);
  });
}
export const repository: BibleRepository = {
  async list() { return (await read<StoredTranslation[]>('translations')).map(r => r.metadata); },
  async books(id) { return (await read<StoredBook[]>('books', id, 'translationId')).sort((a, b) => a.position - b.position).map(({ translationId, position, ...book }) => { void translationId; void position; return book; }); },
  async chapter(id, bookId, number) {
    const row = await read<StoredChapter | undefined>('chapters', [id, bookId, number]);
    return row ? { number: row.number, verses: row.verses } : null;
  },
  async install(bible, fingerprint, progress) {
    const metadata = summarize(bible);
    progress?.(0, metadata.chapterCount);
    try {
      await transaction<void>('readwrite', (tx, done) => {
        const chapters = tx.objectStore('chapters');
        let queued = 0;
        tx.objectStore('translations').add({ id: bible.id, fingerprint, metadata });
        bible.books.forEach((book, position) => {
          tx.objectStore('books').add({ ...book, chapters: book.chapters.map(c => c.number), translationId: bible.id, position });
          for (const chapter of book.chapters) {
            const request = chapters.add({ ...chapter, translationId: bible.id, bookId: book.id });
            const count = ++queued;
            if (progress && count % 10 === 0 && count < metadata.chapterCount) {
              request.onsuccess = () => progress(count, metadata.chapterCount);
            }
          }
        });
        done();
      });
    } catch (error) { if (error instanceof DOMException && error.name === 'ConstraintError') throw new Error('This Bible, or a Bible with this identifier, is already installed.'); throw error; }
    progress?.(metadata.chapterCount, metadata.chapterCount);
  },
  async export(id) {
    const row = await read<StoredTranslation | undefined>('translations', id);
    if (!row) throw new Error('Translation not found.');
    const { bytes, bookCount, chapterCount, verseCount, ...bible } = row.metadata;
    void bytes; void bookCount; void chapterCount; void verseCount;
    const chapters = await read<StoredChapter[]>('chapters', id, 'translationId');
    const books = await this.books(id);
    return { ...bible, books: books.map(b => ({ ...b, chapters: b.chapters.map(n => { const c = chapters.find(c => c.bookId === b.id && c.number === n)!; return { number: c.number, verses: c.verses }; }) })) };
  },
  async update(id, metadata) {
    await transaction<void>('readwrite', (tx, done) => {
      const store = tx.objectStore('translations'), req = store.get(id);
      req.onsuccess = () => { const row = req.result as StoredTranslation | undefined; if (row) store.put({ ...row, metadata: { ...row.metadata, ...metadata } }); done(); };
    });
  },
  async remove(id) {
    const removed = await transaction<boolean>('readwrite', (tx, done) => {
      const translations = tx.objectStore('translations');
      const count = translations.count();
      count.onsuccess = () => {
        if (count.result <= 1) { done(false); return; }
        translations.delete(id);
        for (const name of ['books', 'chapters']) {
          const req = tx.objectStore(name).index('translationId').openCursor(id);
          req.onsuccess = () => { const cursor = req.result; if (cursor) { cursor.delete(); cursor.continue(); } };
        }
        done(true);
      };
    });
    if (!removed) throw new Error(lastBibleError);
  },
  async search(id, query) {
    const terms = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    const chapters = await read<StoredChapter[]>('chapters', id, 'translationId');
    const results = [];
    for (const c of chapters) for (const v of c.verses) {
      if (terms.every(t => v.text.toLocaleLowerCase().includes(t))) results.push({ translationId: id, bookId: c.bookId, chapter: c.number, verse: v.number, text: v.text });
      if (results.length >= 200) return results;
    }
    return results;
  },
};
