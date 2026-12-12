import * as SQLite from 'expo-sqlite';
import { MIGRATIONS, SCHEMA_VERSION } from './migrations';
import { lastBibleError, type BibleRepository } from './repository';
import { summarize, type Bible, type BookSummary, type Chapter, type SearchResult, type Translation } from '../model';
let opening: Promise<SQLite.SQLiteDatabase> | undefined;
async function open() {
  if (!opening) opening = (async () => {
    // FTS5 finalizes its own statements on close. Expo SDK 54 can finalize them twice.
    const db = await SQLite.openDatabaseAsync('scripture.db', { finalizeUnusedStatementsBeforeClosing: false });
    await db.execAsync('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;');
    const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    const version = row?.user_version ?? 0;
    if (version > SCHEMA_VERSION) throw new Error('This Bible database needs a newer app version.');
    await db.withExclusiveTransactionAsync(async tx => {
      for (let v = version; v < SCHEMA_VERSION; v++) {
        await tx.execAsync(MIGRATIONS[v]);
        await tx.execAsync(`PRAGMA user_version=${v + 1}`);
      }
    });
    return db;
  })().catch(error => { opening = undefined; throw error; });
  return opening;
}

async function deletePassages(db: SQLite.SQLiteDatabase, id: string) {
  await db.runAsync('DELETE FROM chapters WHERE translation_id=?', id);
  await db.runAsync('DELETE FROM books WHERE translation_id=?', id);
}

export const repository: BibleRepository = {
  async list() { const db = await open(); return (await db.getAllAsync<{ metadata: string }>('SELECT metadata FROM translations ORDER BY rowid')).map(r => JSON.parse(r.metadata) as Translation); },
  async books(id) {
    const db = await open();
    const books = await db.getAllAsync<{ id: string; name: string; section: string }>('SELECT id,name,section FROM books WHERE translation_id=? ORDER BY position', id);
    const chapters = await db.getAllAsync<{ book_id: string; number: number }>('SELECT book_id,number FROM chapters WHERE translation_id=? ORDER BY number', id);
    return books.map(b => ({ ...b, chapters: chapters.filter(c => c.book_id === b.id).map(c => c.number) })) as BookSummary[];
  },
  async chapter(id, bookId, number) { const row = await (await open()).getFirstAsync<{ content: string }>('SELECT content FROM chapters WHERE translation_id=? AND book_id=? AND number=?', id, bookId, number); return row ? JSON.parse(row.content) as Chapter : null; },
  async install(bible, fingerprint, progress) {
    const db = await open(), metadata = summarize(bible);
    progress?.(0, metadata.chapterCount);
    await db.withExclusiveTransactionAsync(async tx => {
      const duplicate = await tx.getFirstAsync('SELECT id FROM translations WHERE id=? OR fingerprint=?', bible.id, fingerprint);
      if (duplicate) throw new Error('This Bible, or a Bible with this identifier, is already installed.');
      // Clear rows left by older deletes on connections without foreign-key enforcement.
      await deletePassages(tx, bible.id);
      await tx.runAsync('INSERT INTO translations VALUES (?,?,?)', bible.id, JSON.stringify(metadata), fingerprint);
      let done = 0;
      for (let i = 0; i < bible.books.length; i++) {
        const book = bible.books[i];
        await tx.runAsync('INSERT INTO books VALUES (?,?,?,?,?)', bible.id, book.id, i, book.name, book.section);
        for (const c of book.chapters) {
          await tx.runAsync('INSERT INTO chapters VALUES (?,?,?,?)', bible.id, book.id, c.number, JSON.stringify(c));
          for (let start = 0; start < c.verses.length; start += 100) {
            const batch = c.verses.slice(start, start + 100);
            await tx.runAsync(`INSERT INTO scripture_search VALUES ${batch.map(() => '(?,?,?,?,?)').join(',')}`,
              ...batch.flatMap(v => [bible.id, book.id, c.number, v.number, v.text]));
          }
          done++;
          if (done % 10 === 0 && done < metadata.chapterCount) progress?.(done, metadata.chapterCount);
        }
      }
    });
    progress?.(metadata.chapterCount, metadata.chapterCount);
  },
  async export(id) {
    const metadata = (await this.list()).find(t => t.id === id);
    if (!metadata) throw new Error('Translation not found.');
    const { bytes, bookCount, chapterCount, verseCount, ...bible } = metadata;
    void bytes; void bookCount; void chapterCount; void verseCount;
    const books: Bible['books'] = [];
    for (const b of await this.books(id)) {
      const chapters: Chapter[] = [];
      for (const n of b.chapters) { const c = await this.chapter(id, b.id, n); if (c) chapters.push(c); }
      books.push({ ...b, chapters });
    }
    return { ...bible, books };
  },
  async update(id, metadata) {
    const existing = (await this.list()).find(t => t.id === id);
    if (!existing) throw new Error('Translation not found.');
    await (await open()).runAsync('UPDATE translations SET metadata=? WHERE id=?', JSON.stringify({ ...existing, ...metadata }), id);
  },
  async remove(id) {
    const db = await open(); await db.withExclusiveTransactionAsync(async tx => {
      const count = await tx.getFirstAsync<{ total: number }>('SELECT COUNT(*) AS total FROM translations');
      if ((count?.total ?? 0) <= 1) throw new Error(lastBibleError);
      await tx.runAsync('DELETE FROM scripture_search WHERE translation_id=?', id);
      await deletePassages(tx, id);
      await tx.runAsync('DELETE FROM translations WHERE id=?', id);
    });
  },
  async search(id, query) {
    const terms = query.trim().split(/\s+/).filter(Boolean).map(t => `"${t.replace(/"/g, '""')}"`).join(' AND ');
    if (!terms) return [];
    const rows = await (await open()).getAllAsync<{ book_id: string; chapter: number; verse: string; text: string }>('SELECT book_id,chapter,verse,text FROM scripture_search WHERE scripture_search MATCH ? AND translation_id=? LIMIT 200', terms, id);
    return rows.map(r => ({ translationId: id, bookId: r.book_id, chapter: Number(r.chapter), verse: r.verse, text: r.text })) as SearchResult[];
  },
};
