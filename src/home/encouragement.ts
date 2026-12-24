import type { AppLanguage } from '../i18n/language';
import { translate } from '../i18n/messages';

// The English text comes from the public domain World English Bible. Tamil and Hindi are
// renderings of those passages for the Home card and are available offline.
const passages = ['psalm46', 'psalm119', 'proverbs', 'isaiah', 'matthew', 'john', 'philippians', 'peter', 'psalm23', 'psalm27', 'psalm34', 'psalm55', 'psalm56', 'psalm62', 'psalm121', 'proverbs16', 'isaiah26', 'isaiah40', 'jeremiah29', 'lamentations3', 'matthew6', 'matthew7', 'matthew28', 'john8', 'john16', 'romans8', 'romans15', 'corinthians5', 'philippians4', 'hebrews13', 'james1'] as const;

function localizedVerse(passage: typeof passages[number], language: AppLanguage) {
  return {
    reference: translate(language, `home.verse.${passage}.ref`),
    text: translate(language, `home.verse.${passage}.text`),
  };
}

export const encouragementVerses = passages.map(passage => localizedVerse(passage, 'en-US'));

export function encouragementForDate(date = new Date(), language: AppLanguage = 'en-US') {
  // One fixed passage for each local calendar day, 1–31. Shorter months simply stop earlier.
  const index = date.getDate() - 1;
  return language === 'en-US' ? encouragementVerses[index] : localizedVerse(passages[index], language);
}
