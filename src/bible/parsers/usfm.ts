import { ScriptureBuilder } from './shared';
import { standardSection } from './bookIds';
export function parseUSFM(source: string, name: string) {
  // Word attributes and alignment milestones are metadata, not scripture text.
  source = source.replace(/\\\+?w(?:h|g)?\s+([^\\|]*)(?:\|[^\\]*)?\\\+?w(?:h|g)?\*/g, '$1')
    .replace(/\\[a-z\d]+-(?:s|e)\b[^\\]*\\\*/gi, '');
  const builder = new ScriptureBuilder(name);
  const tokens = source.split(/(\\[+\w]+(?:\*|[ \t]+)?)/g);
  let marker = '';
  let note: { kind: 'footnote' | 'crossReference'; text: string } | undefined;
  const unsupported = new Set(['fig', 'va', 'ca', 'vp']);
  let skip = false;
  for (const token of tokens) {
    if (token.startsWith('\\')) {
      marker = token.trim().slice(1);
      if (marker === 'f' || marker === 'x') { note = { kind: marker === 'f' ? 'footnote' : 'crossReference', text: '' }; continue; }
      if (marker === 'f*' || marker === 'x*') {
        if (note && builder.verse) { (builder.verse.annotations ??= []).push({ ...note, text: note.text.replace(/^\s*[+\-]\s*/, '').trim() }); }
        note = undefined; marker = ''; continue;
      }
      if (unsupported.has(marker)) { skip = true; continue; }
      if (marker.endsWith('*')) { skip = false; marker = ''; }
      if (/^(p|m|q\d*|pi\d*|li\d*)$/.test(marker)) builder.paragraph = true;
      continue;
    }
    if (note) { note.text += token; continue; }
    if (skip) continue;
    if (marker === 'id') { const [id] = token.trim().split(/\s+/); builder.addBook(id.toUpperCase(), id.toUpperCase(), standardSection(id.toUpperCase())); }
    else if (marker === 'h' || marker === 'toc2') { if (builder.book) builder.book.name = token.trim(); }
    else if (marker === 'c') { builder.addChapter(Number(token.trim())); }
    else if (marker === 'v') {
      const match = token.match(/^\s*(\S+)\s+([\s\S]*)$/);
      if (!match) throw new Error('Malformed USFM verse.');
      builder.addVerse(match[1]); builder.append(match[2]);
    } else if (/^(s\d*|ms\d*|d)$/.test(marker)) builder.heading = token.trim();
    else if (!/^(ide|usfm|mt\d*|mte\d*|toc\d*|rem|cl|cp|r|ip|is\d*|imt\d*|ie)$/.test(marker)) builder.append(token);
    marker = '';
  }
  if (note) throw new Error('Unclosed USFM footnote or cross-reference.');
  return builder.clean();
}
