import { ScriptureBuilder } from './shared';
import { standardSection } from './bookIds';
import { readXML, tag, children, attrs, plain, type XmlNode } from './xml';
export function parseUSX(source: string, name: string) {
  const builder = new ScriptureBuilder(name);
  const nodes = readXML(source);
  if (!nodes.some(n => tag(n) === 'usx')) throw new Error('Expected a USX document.');
  function walk(nodes: XmlNode[]) {
    for (const node of nodes) {
      const t = tag(node), a = attrs(node), inner = children(node);
      if (t === '#text') builder.append(String(node['#text']));
      else if (t === 'book') builder.addBook(a.code, plain(inner).trim() || a.code, standardSection(a.code));
      else if (t === 'chapter' && !a.eid) builder.addChapter(Number(a.number));
      else if (t === 'verse' && !a.eid) builder.addVerse(String(a.number));
      else if (t === 'verse' && a.eid) builder.verse = undefined;
      else if (t === 'note') { if (builder.verse) (builder.verse.annotations ??= []).push({ kind: a.style?.startsWith('x') ? 'crossReference' : 'footnote', text: plain(inner).trim() }); }
      else if (t === 'para' && /^(s\d*|ms\d*|d)$/.test(a.style)) builder.heading = plain(inner).trim();
      else if (t === 'para' && /^(h|toc2)$/.test(a.style)) { if (builder.book) builder.book.name = plain(inner).trim(); }
      else if (t === 'para' && /^(mt|toc|rem|ip|is|imt)/.test(a.style)) continue;
      else if (t === 'char' && ['va', 'ca', 'vp'].includes(a.style)) continue;
      else if (['figure', 'optbreak', 'chapter', 'verse'].includes(t)) continue;
      else { if (t === 'para') builder.paragraph = true; walk(inner); }
    }
  }
  walk(nodes); return builder.clean();
}
