import type { BibleBook, Chapter } from '../model';
import { STANDARD_BOOK_IDS, standardSection } from './bookIds';
import { emptyBible } from './shared';
import { attrs, children, plain, readXML, tag } from './xml';

// Upstream abbreviations in the same order as STANDARD_BOOK_IDS. Job (jó) and John (jo) are distinct.
const bookIds = new Map('gn ex lv nm dt js jz rt 1sm 2sm 1rs 2rs 1cr 2cr ed ne et jó sl pv ec ct is jr lm ez dn os jl am ob jn mq na hc sf ag zc ml mt mc lc jo atos rm 1co 2co gl ef fp cl 1ts 2ts 1tm 2tm tt fm hb tg 1pe 2pe 1jo 2jo 3jo jd ap'
  .split(' ').map((abbreviation, index) => [abbreviation, STANDARD_BOOK_IDS[index]]));

const apocrypha = new Map([
  ['1esd', '1ES'], ['2esd', '2ES'], ['tb', 'TOB'], ['jt', 'JDT'], ['ester-grego', 'ESG'], ['sb', 'WIS'],
  ['eclo', 'SIR'], ['br', 'BAR'], ['oracao-azarias', 'S3Y'], ['susana', 'SUS'], ['bel-dragao', 'BEL'],
  ['oracao-manasses', 'MAN'], ['1mc', '1MA'], ['2mc', '2MA'],
]);

function bibleFromFilename(name: string) {
  const filename = name.match(/^([a-z]{2,3})_([a-z0-9][a-z0-9-]*)(?: \(\d+\))?$/i);
  if (!filename) return emptyBible(name);
  const [, language, edition] = filename;
  return {
    ...emptyBible(`${language}_${edition}`),
    name: edition.toUpperCase(),
    abbreviation: edition.toUpperCase(),
    language: language.toLowerCase(),
  };
}

function bookFromAbbreviation(abbreviation: unknown, name: unknown, chapters: Chapter[]): BibleBook {
  if (typeof abbreviation !== 'string' || !abbreviation.trim()) throw new Error('A book in this Bible has no abbreviation.');
  const key = abbreviation.trim().normalize('NFC').toLowerCase();
  const extraId = apocrypha.get(key);
  const id = bookIds.get(key) ?? extraId ?? key.toUpperCase();
  return { id, name: typeof name === 'string' && name.trim() ? name.trim() : id, section: extraId ? 'Apocrypha' : standardSection(id), chapters };
}

export function parseThiagobodrukJSON(source: unknown[], name: string) {
  const bible = bibleFromFilename(name);
  for (const value of source) {
    if (!value || typeof value !== 'object' || !('abbrev' in value) || !('chapters' in value) || !Array.isArray(value.chapters)) {
      throw new Error('Expected a thiagobodruk Bible JSON file containing books and chapter arrays.');
    }
    const chapters: Chapter[] = [];
    for (const [chapterIndex, sourceChapter] of value.chapters.entries()) {
      if (!Array.isArray(sourceChapter)) throw new Error('Expected an array of verses for each chapter.');
      const verses = sourceChapter.flatMap((text, verseIndex) => {
        if (typeof text !== 'string') throw new Error('Expected verse text in the chapter array.');
        return text.trim() ? [{ number: String(verseIndex + 1), text }] : [];
      });
      // Blank placeholders preserve numbering in the source arrays but have no readable content.
      if (verses.length) chapters.push({ number: chapterIndex + 1, verses });
    }
    bible.books.push(bookFromAbbreviation(value.abbrev, 'name' in value ? value.name : undefined, chapters));
  }
  return bible;
}

export function parseThiagobodrukXML(source: string, name: string) {
  const bible = bibleFromFilename(name);
  const root = readXML(source).find(node => tag(node) === 'bible');
  if (!root) throw new Error('Expected a thiagobodruk Bible XML document.');
  for (const book of children(root).filter(node => tag(node) === 'b')) {
    const chapters: Chapter[] = [];
    for (const chapter of children(book).filter(node => tag(node) === 'c')) {
      const verses = children(chapter).filter(node => tag(node) === 'v').flatMap(verse => {
        const text = plain(children(verse));
        return text.trim() ? [{ number: attrs(verse).n ?? '', text }] : [];
      });
      if (verses.length) chapters.push({ number: Number(attrs(chapter).n), verses });
    }
    const { id, n } = attrs(book);
    bible.books.push(bookFromAbbreviation(id, n, chapters));
  }
  return bible;
}
