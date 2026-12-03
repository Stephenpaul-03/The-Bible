const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const load = loader();
const { parseBible } = load('src/bible/parsers/index.ts');
const { scriptureIdentity } = load('src/bible/validation.ts');
const sample = () => ({ format: 'the-bible', version: 1, id: 'test', name: 'Test Bible', abbreviation: 'TST', language: 'en', canon: 'custom', versification: 'source', books: [{ id: 'GEN', name: 'Genesis', section: 'Torah', chapters: [{ number: 1, verses: [{ number: '1', text: 'In the beginning God created.' }, { number: '2-3', text: 'And there was light.', paragraph: true, annotations: [{ kind: 'footnote', text: 'A note' }] }] }] }] });
module.exports = { sample };
test('native JSON round trips unicode, annotations, canon and verse bridges', () => {
  const bible = sample(); bible.books[0].chapters[0].verses[0].text = 'ஆதியிலே தேவன்';
  assert.deepEqual(parseBible(JSON.stringify(bible)).bible, bible);
});
test('USFM preserves inline text, headings, footnotes, references and paragraphs', () => {
  const { bible } = parseBible('\\id GEN\n\\h Genesis\n\\c 1\n\\s1 Creation\n\\p\n\\v 1 In the \\nd beginning\\nd* God.\\f + \\ft A note.\\f* More.\\x + \\xt John 1:1\\x*\n\\v 2-3 Light.');
  const [v, v2] = bible.books[0].chapters[0].verses;
  assert.equal(v.text, 'In the beginning God. More.'); assert.equal(v.heading, 'Creation'); assert.equal(v.paragraph, true);
  assert.equal(v.annotations[0].text, 'A note.'); assert.equal(v.annotations[1].kind, 'crossReference'); assert.equal(v2.number, '2-3');
});
test('USX preserves ordered inline scripture, excludes notes from text and ignores end milestones', () => {
  const { bible } = parseBible('<usx version="3.0"><book code="JHN" style="id">John</book><chapter number="1" style="c" sid="JHN 1"/><para style="s1">The Word</para><para style="p"><verse number="1" style="v" sid="JHN 1:1"/>In the <char style="nd">beginning</char> was the Word.<note caller="+" style="f"><char style="ft">A note.</char></note><verse eid="JHN 1:1"/></para><chapter eid="JHN 1"/></usx>');
  const v = bible.books[0].chapters[0].verses[0]; assert.equal(v.text, 'In the beginning was the Word.'); assert.equal(v.heading, 'The Word'); assert.equal(v.annotations[0].text, 'A note.');
});
test('Zefania keeps inline scripture and extracts notes and headings', () => {
  const { bible } = parseBible('<XMLBIBLE biblename="My Bible"><BIBLEBOOK bnumber="1" bname="Genesis"><CHAPTER cnumber="1"><CAPTION>Creation</CAPTION><VERS vnumber="1">In <STYLE css="font-style:italic">the beginning</STYLE>.<NOTE>Footnote</NOTE></VERS></CHAPTER></BIBLEBOOK></XMLBIBLE>');
  assert.equal(bible.name, 'My Bible'); assert.equal(bible.books[0].chapters[0].verses[0].text, 'In the beginning.'); assert.equal(bible.books[0].chapters[0].verses[0].annotations[0].text, 'Footnote');
});
test('malformed structures, duplicates, empty scripture and XML entities are rejected', () => {
  for (const source of ['{', '<usx><book></usx>', '<!DOCTYPE usx [<!ENTITY x "foo">]><usx/>', '\\id GEN\n\\c 1\n\\v 1 Hello\\v 1 Duplicate', '\\id GEN\n\\c 1', '\\v 1 Without a chapter', 'not a Bible']) assert.throws(() => parseBible(source));
  const b = sample(); b.books.push(b.books[0]); assert.throws(() => parseBible(JSON.stringify(b)), /Duplicate book/);
});
test('sparse translations retain supplied chapters and report gaps', () => {
  const b = sample(); b.books[0].chapters[0].number = 3;
  assert.ok(parseBible(JSON.stringify(b)).warnings.some(w => w.includes('gap')));
});
test('scripture duplicate identity ignores metadata changes', () => {
  const a = sample(), b = sample(); b.name = 'New title'; b.id = 'another';
  assert.equal(scriptureIdentity(a), scriptureIdentity(b));
});
test('USFM word attributes and alignment markers never leak into scripture', () => {
  const { bible } = parseBible('\\id GEN\n\\c 1\n\\v 1 \\zaln-s |x-strong="H1"\\*\\w God|strong="H430"\\w* created.\\zaln-e\\*');
  assert.equal(bible.books[0].chapters[0].verses[0].text, 'God created.');
});
test('note-only verse numbering is preserved for textual variants', () => {
  const { bible } = parseBible('\\id LUK\n\\c 17\n\\v 36 \\f + \\ft A textual variant is omitted here.\\f*');
  assert.equal(bible.books[0].chapters[0].verses[0].text, '');
  assert.ok(bible.books[0].chapters[0].verses[0].annotations.length);
});
test('the bundled optional starter is a complete structured WEB with clean text', () => {
  const source = require('../../../assets/bibles/web.json');
  const { bible } = parseBible(JSON.stringify(source));
  assert.equal(bible.books.length, 66);
  assert.equal(bible.books.reduce((n,b)=>n+b.chapters.length,0), 1189);
  for (const b of bible.books) for (const c of b.chapters) for (const v of c.verses) assert.doesNotMatch(v.text, /\\[a-z]|\|strong=|x-strong=/i);
  assert.equal(bible.books[0].chapters[0].verses[0].text, 'In the beginning, God created the heavens and the earth.');
});
