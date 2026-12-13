import type { AppLanguage } from '../i18n/language';
import { translate } from '../i18n/messages';

// The English text comes from the public domain World English Bible. Tamil and Hindi are
// renderings of those passages for the Home card and are available offline.
const passages = ['psalm46', 'psalm119', 'proverbs', 'isaiah', 'matthew', 'john', 'philippians', 'peter'] as const;

function localizedVerse(passage: typeof passages[number], language: AppLanguage) {
  return {
    reference: translate(language, `home.verse.${passage}.ref`),
    text: translate(language, `home.verse.${passage}.text`),
  };
}

export const encouragementVerses = passages.map(passage => localizedVerse(passage, 'en-US'));

export function encouragementForDate(date = new Date(), language: AppLanguage = 'en-US') {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  const index = ((day % passages.length) + passages.length) % passages.length;
  return language === 'en-US' ? encouragementVerses[index] : localizedVerse(passages[index], language);
}
