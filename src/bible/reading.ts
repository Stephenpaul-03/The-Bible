import type { Verse } from './model';
export function paragraphs(verses: Verse[], verseByVerse: boolean): Verse[][] {
  const result: Verse[][] = [];
  for (const verse of verses) {
    if (verseByVerse || verse.paragraph || verse.heading || !result.length) result.push([]);
    result[result.length - 1].push(verse);
  }
  return result;
}
