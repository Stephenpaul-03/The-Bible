export const SCHEMA_VERSION = 1;
export const MIGRATIONS = [
  `CREATE TABLE translations (id TEXT PRIMARY KEY, metadata TEXT NOT NULL, fingerprint TEXT NOT NULL UNIQUE);
   CREATE TABLE books (translation_id TEXT NOT NULL REFERENCES translations(id) ON DELETE CASCADE, id TEXT NOT NULL, position INTEGER NOT NULL, name TEXT NOT NULL, section TEXT NOT NULL, PRIMARY KEY(translation_id,id));
   CREATE TABLE chapters (translation_id TEXT NOT NULL, book_id TEXT NOT NULL, number INTEGER NOT NULL, content TEXT NOT NULL, PRIMARY KEY(translation_id,book_id,number), FOREIGN KEY(translation_id,book_id) REFERENCES books(translation_id,id) ON DELETE CASCADE);
   CREATE VIRTUAL TABLE scripture_search USING fts5(translation_id UNINDEXED, book_id UNINDEXED, chapter UNINDEXED, verse UNINDEXED, text, tokenize='unicode61');`,
] as const;
