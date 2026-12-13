import type { AppLanguage } from './language';
import enUS from './locales/en-US.json';
import enGB from './locales/en-GB.json';
import ta from './locales/ta.json';
import hi from './locales/hi.json';

export type MessageKey = keyof typeof enUS;
export type MessageValues = Readonly<Record<string, string | number>>;
export type Translate = (key: MessageKey, values?: MessageValues) => string;

const dictionaries: Record<AppLanguage, Partial<Record<MessageKey, string>>> = {
  'en-US': enUS, 'en-GB': enGB, ta, hi,
};

export function translate(language: AppLanguage, key: MessageKey, values?: MessageValues): string {
  const template = dictionaries[language][key] ?? enUS[key];
  return template.replace(/\{([a-zA-Z][a-zA-Z0-9]*)\}/g, (placeholder, name: string) => {
    return values && Object.hasOwn(values, name) ? String(values[name]) : placeholder;
  });
}
