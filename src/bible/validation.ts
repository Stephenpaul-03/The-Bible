import type { Bible, ImportPreview } from './model';
function fail(message: string): never { throw new Error(message); }
function text(value: unknown, label: string): asserts value is string {
  if (typeof value !== 'string' || !value.trim() || value.length > 2000) fail(`${label} must be nonempty text (up to 2,000 characters).`);
}
export function validateBible(input: unknown): { bible: Bible; warnings: string[] } {
  if (!input || typeof input !== 'object') fail('Expected a Bible object.');
  const b = input as Bible;
  if (b.format !== 'the-bible' || b.version !== 1) fail('Expected the-bible JSON format, version 1.');
  for (const key of ['id', 'name', 'abbreviation', 'language', 'canon', 'versification'] as const) text(b[key], key);
  if (b.license !== undefined) text(b.license, 'license');
  if (!Array.isArray(b.books) || !b.books.length) fail('The Bible contains no books.');
  const ids = new Set<string>();
  const warnings: string[] = [];
  for (const book of b.books) {
    if (!book || typeof book !== 'object') fail('Invalid book.');
    text(book.id, 'Book ID'); text(book.name, 'Book name'); text(book.section, 'Book section');
    if (ids.has(book.id)) fail(`Duplicate book: ${book.id}.`);
    ids.add(book.id);
    if (!Array.isArray(book.chapters) || !book.chapters.length) fail(`${book.name} has no chapters.`);
    let previous = 0;
    for (const chapter of book.chapters) {
      if (!chapter || !Number.isSafeInteger(chapter.number) || chapter.number < 1 || chapter.number <= previous) fail(`${book.name}: chapters must be unique positive numbers in order.`);
      if (chapter.number !== previous + 1) warnings.push(`${book.name}: a gap precedes chapter ${chapter.number}.`);
      previous = chapter.number;
      if (!Array.isArray(chapter.verses) || !chapter.verses.length) fail(`${book.name} ${chapter.number} contains no verses.`);
      const labels = new Set<string>();
      let expectedVerse = 1;
      for (const verse of chapter.verses) {
        if (!verse || typeof verse !== 'object') fail('Invalid verse.');
        text(verse.number, 'Verse label');
        if (!/^[0-9]+[a-z]?(?:[-–][0-9]+[a-z]?)?$/i.test(verse.number)) fail(`Invalid verse label: ${verse.number}.`);
        if (labels.has(verse.number)) fail(`${book.name} ${chapter.number}: duplicate verse ${verse.number}.`);
        labels.add(verse.number);
        const start = Number.parseInt(verse.number, 10);
        if (start > expectedVerse) warnings.push(`${book.name} ${chapter.number}: a verse gap precedes ${verse.number}.`);
        const end = Number.parseInt(verse.number.split(/[-–]/).at(-1)!, 10);
        if (end < start) fail(`Invalid verse range: ${verse.number}.`);
        expectedVerse = Math.max(expectedVerse, end + 1);
        if (typeof verse.text !== 'string' || (!verse.text.trim() && !verse.annotations?.length)) fail(`${book.name} ${chapter.number}:${verse.number} has no text.`);
        if (verse.heading !== undefined) text(verse.heading, 'Heading');
        if (verse.paragraph !== undefined && typeof verse.paragraph !== 'boolean') fail('Invalid paragraph marker.');
        if (verse.annotations !== undefined) {
          if (!Array.isArray(verse.annotations)) fail('Annotations must be an array.');
          for (const note of verse.annotations) {
            if (!note || !['footnote', 'crossReference'].includes(note.kind)) fail('Invalid annotation kind.');
            text(note.text, 'Annotation');
          }
        }
      }
    }
  }
  warnings.push('Completeness is checked within the supplied structure. No fixed canon or verse counts are assumed.');
  return { bible: b, warnings };
}
// Stable across metadata edits and book ordering. Used with SHA-256 before storage.
export function scriptureIdentity(b: Bible): string {
  return JSON.stringify(b.books.map(book => [book.id, book.chapters.map(c => [c.number, c.verses.map(v => [v.number, v.text])])]).sort((a, z) => String(a[0]).localeCompare(String(z[0]))));
}
export type { ImportPreview };
