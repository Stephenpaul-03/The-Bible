import type { Bible, BibleBook, Chapter, Verse } from '../model';
export function emptyBible(name: string): Bible {
  return { format: 'the-bible', version: 1, id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'imported', name, abbreviation: 'BYOB', language: 'und', canon: 'custom', versification: 'source', books: [] };
}
export class ScriptureBuilder {
  bible: Bible;
  book?: BibleBook;
  chapter?: Chapter;
  verse?: Verse;
  heading = '';
  paragraph = false;
  constructor(name: string) { this.bible = emptyBible(name); }
  addBook(id: string, name: string, section = 'Scripture') {
    this.book = { id, name, section, chapters: [] }; this.bible.books.push(this.book); this.chapter = undefined; this.verse = undefined; this.heading = ''; this.paragraph = false;
  }
  addChapter(number: number) {
    if (!this.book) throw new Error('A chapter appears before a book.');
    this.chapter = { number, verses: [] }; this.book.chapters.push(this.chapter); this.verse = undefined;
  }
  addVerse(number: string) {
    if (!this.chapter) throw new Error('A verse appears before a chapter.');
    this.verse = { number, text: '', ...(this.heading ? { heading: this.heading } : {}), ...(this.paragraph ? { paragraph: true } : {}) };
    this.chapter.verses.push(this.verse); this.heading = ''; this.paragraph = false;
  }
  append(text: string) { if (this.verse) this.verse.text += text; }
  clean() {
    for (const b of this.bible.books) for (const c of b.chapters) for (const v of c.verses) v.text = v.text.replace(/\s+/g, ' ').trim();
    return this.bible;
  }
}
