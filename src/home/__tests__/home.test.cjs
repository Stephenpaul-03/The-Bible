const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../../../scripts/test-support/load-ts.cjs');
const { homeReading, recentChapters, recentStudy } = loader()('src/home/model.ts');
const entry = (bookId, at, patch = {}) => ({ translationId: 'web', bookId, chapter: 1, at, ...patch });
test('Home shows three distinct installed chapters by actual visit date and keeps the latest offset', () => {
  const history = [entry('GEN', '2026-12-06T12:00:00Z', { offset: 10 }), entry('GEN', '2026-12-07T12:00:00Z', { offset: 250, verse: '3' }), entry('EXO', '2026-12-07T14:00:00+02:00'), entry('MAT', '2026-12-07T13:00:00Z'), entry('REV', '2026-12-08T00:00:00Z', { translationId: 'removed' }), entry('RUT', '2026-12-05T00:00:00Z')];
  const snapshot = JSON.stringify(history);
  const result = recentChapters(history, [{ id: 'web' }]);
  assert.deepEqual(result.map(item => item.bookId), ['REV', 'MAT', 'GEN']);
  assert.equal(result[2].offset, 250); assert.equal(result[2].verse, undefined);
  assert.equal(JSON.stringify(history), snapshot);
});
test('Home handles a fresh library, removed translations and the same chapter in different Bibles', () => {
  assert.deepEqual(recentChapters([], []), []);
  const history = [entry('GEN', '2026-12-07T00:00:00Z'), entry('GEN', '2026-12-06T00:00:00Z', { translationId: 'other' }), entry('REV', 'invalid')];
  assert.deepEqual(recentChapters(history, []), []);
  assert.equal(recentChapters(history, [{ id: 'web' }, { id: 'other' }]).length, 2);
  assert.deepEqual(recentChapters(history, [{ id: 'web' }], 0), []);
});
test('recent Study uses update time, keeps retained notes from removed Bibles and does not mutate data', () => {
  const items = [{ id: 'old-note', createdAt: '2025-01-01', updatedAt: '2026-12-07T10:00:00Z', reference: { translationId: 'removed' } }, { id: 'bookmark', createdAt: '2026-12-06', updatedAt: '2026-12-06T10:00:00Z' }, { id: 'highlight', updatedAt: '2026-12-07T11:00:00+02:00' }];
  const snapshot = JSON.stringify(items);
  assert.deepEqual(recentStudy(items).map(item => item.id), ['old-note', 'highlight']);
  assert.equal(JSON.stringify(items), snapshot);
  assert.deepEqual(recentStudy([]), []);
});

test('recent chapters use the selected Bible and collapse translation duplicates without reusing another version’s offset', () => {
  const result = recentChapters([entry('GEN', '2026-12-10', { translationId: 'removed', offset: 900 }), entry('GEN', '2026-12-09'), entry('JHN', '2026-12-08', { chapter: 3 })], [{ id: 'web' }, { id: 'kjv' }], 3, 'kjv');
  assert.deepEqual(result, [{ translationId: 'kjv', bookId: 'GEN', chapter: 1 }, { translationId: 'kjv', bookId: 'JHN', chapter: 3 }]);
});

test('clearing Resume shows the Home verse card after restart without reviving reading history', () => {
  const { clearReadingResume, restorePersonal, defaultPersonal, recordReading } = loader()('src/bible/personal.ts');
  const reference = { translationId: 'web', bookId: 'JHN', chapter: 3, offset: 246 };
  const original = { ...defaultPersonal, lastRead: reference, history: [{ ...reference, at: '2026-12-10' }, entry('GEN', '2026-12-09')] };
  const cleared = restorePersonal(JSON.stringify(clearReadingResume(original)));
  assert.equal(cleared.lastRead, null);
  assert.equal(homeReading(cleared, [{ id: 'web' }]), null);
  assert.deepEqual(cleared.history, original.history);
  assert.equal(recentChapters(cleared.history, [{ id: 'web' }]).length, 2);
  assert.deepEqual(homeReading(recordReading(cleared, reference), [{ id: 'web' }]), reference);
  assert.equal(homeReading(cleared, []), null);
  assert.equal(homeReading(defaultPersonal, [{ id: 'web' }]), null);
});
test('the empty reading card has a stable daily verse from the bundled public domain Bible', () => {
  const { encouragementForDate, encouragementVerses } = loader()('src/home/encouragement.ts');
  const bible = require('../../../assets/bibles/web.json');
  for (const verse of encouragementVerses) assert.ok(bible.books.some(book => book.chapters.some(chapter => chapter.verses.some(v => `${book.name} ${chapter.number}:${v.number}` === verse.reference && v.text === verse.text))));
  const morning = encouragementForDate(new Date(2026, 11, 10, 1)), evening = encouragementForDate(new Date(2026, 11, 10, 22));
  assert.equal(morning, evening);
  assert.notEqual(morning, encouragementForDate(new Date(2026, 11, 11)));
  assert.deepEqual(encouragementForDate(new Date(2026, 11, 10), 'en-GB'), morning);
  for (let offset = 0; offset < encouragementVerses.length; offset++) {
    const date = new Date(2026, 11, 10 + offset);
    for (const [language, script] of [['ta', /[\u0B80-\u0BFF]/], ['hi', /[\u0900-\u097F]/]]) {
      const verse = encouragementForDate(date, language);
      assert.match(verse.reference, script);
      assert.match(verse.text, script);
    }
  }
});

test('Home previews survive restart as bounded two-verse snapshots and clearing Resume keeps them for recents',()=>{
  const {compactHomePreviews}=loader()('src/home/previews.ts');
  const {defaultPersonal,restorePersonal,clearReadingResume}=loader()('src/bible/personal.ts');
  const raw=Object.fromEntries(Array.from({length:12},(_,i)=>[String(i),{name:'John',content:{number:i+1,verses:Array.from({length:40},(_,n)=>({number:String(n+1),text:'Words'}))}}]));
  const compact=compactHomePreviews(raw);assert.equal(Object.keys(compact).length,8);assert.equal(compact['11'].content.verses.length,2);
  const restored=restorePersonal(JSON.stringify({...defaultPersonal,homePreviews:compact}));
  assert.deepEqual(clearReadingResume(restored).homePreviews,compact);
  assert.deepEqual(compactHomePreviews({broken:{name:'bad',content:{number:1,verses:[null]}}}),{});
});
test('all 31 calendar days have a distinct offline passage and the same day stays consistent across months', () => {
  const { encouragementForDate, encouragementVerses } = loader()('src/home/encouragement.ts');
  assert.equal(encouragementVerses.length, 31);
  const references = new Set(Array.from({ length: 31 }, (_, day) => encouragementForDate(new Date(2026, 11, day + 1)).reference));
  assert.equal(references.size, 31);
  for (const day of [1, 15, 28, 31]) assert.deepEqual(encouragementForDate(new Date(2026, 11, day)), encouragementForDate(new Date(2027, 0, day)));
  assert.deepEqual(encouragementForDate(new Date(2028, 1, 29)), encouragementVerses[28]);
});
