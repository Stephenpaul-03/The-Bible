import { ScriptureBuilder } from './shared';
import { STANDARD_BOOK_IDS, standardSection } from './bookIds';
import { readXML, tag, children, attrs, plain, type XmlNode } from './xml';
export function parseZefania(source: string, name: string) {
  const builder = new ScriptureBuilder(name);
  const root = readXML(source).find(n => tag(n) === 'XMLBIBLE');
  if (!root) throw new Error('Expected Zefania XMLBIBLE.');
  builder.bible.name = attrs(root).biblename || name;
  function verseText(nodes: XmlNode[]): string {
    return nodes.map(n => {
      const t = tag(n);
      if (t === 'NOTE' || t === 'XREF') { if (builder.verse) (builder.verse.annotations ??= []).push({ kind: t === 'NOTE' ? 'footnote' : 'crossReference', text: plain(children(n)).trim() }); return ''; }
      return t === '#text' ? String(n['#text']) : verseText(children(n));
    }).join('');
  }
  for (const book of children(root).filter(n => tag(n) === 'BIBLEBOOK')) {
    const a = attrs(book);
    const id = STANDARD_BOOK_IDS[Number(a.bnumber) - 1] ?? a.bnumber;
    builder.addBook(id, a.bname || a.bsname || a.bnumber, a.btestament || standardSection(id));
    for (const chapter of children(book).filter(n => tag(n) === 'CHAPTER')) {
      builder.addChapter(Number(attrs(chapter).cnumber));
      for (const verse of children(chapter)) {
        if (tag(verse) === 'CAPTION') builder.heading = plain(children(verse)).trim();
        if (tag(verse) !== 'VERS') continue;
        builder.addVerse(String(attrs(verse).vnumber)); builder.append(verseText(children(verse)));
      }
    }
  }
  return builder.clean();
}
