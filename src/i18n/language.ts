export const appLanguages = [
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-GB', label: 'English (UK)' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'hi', label: 'हिन्दी' },
] as const;

export type AppLanguage = typeof appLanguages[number]['code'];
export type AppLanguagePreference = AppLanguage | 'system';

function languageBase(value: string) {
  return value.trim().toLowerCase().split(/[-_\s(]+/)[0];
}

export function bibleMatchesAppLanguage(language: AppLanguage, bibleLanguage: string): boolean {
  const base = languageBase(bibleLanguage);
  switch (languageBase(language)) {
    case 'en': return ['en', 'eng', 'english'].includes(base);
    case 'ta': return ['ta', 'tam', 'tamil', 'தமிழ்'].includes(base);
    case 'hi': return ['hi', 'hin', 'hindi', 'हिंदी', 'हिन्दी'].includes(base);
    default: return languageBase(language) === base;
  }
}

export function restoreAppLanguage(value: unknown): AppLanguagePreference {
  return appLanguages.find(language => language.code === value)?.code ?? 'system';
}

export function resolveAppLanguage(preference: AppLanguagePreference, languageTags: readonly string[]): AppLanguage {
  if (preference !== 'system') return preference;
  for (const tag of languageTags) {
    const normalizedTag = tag.toLowerCase().replace(/_/g, '-');
    const base = normalizedTag.split('-')[0];
    const match = appLanguages.find(({ code }) => code.toLowerCase() === normalizedTag)
      ?? appLanguages.find(({ code }) => code.toLowerCase() === base)
      ?? appLanguages.find(({ code }) => code.toLowerCase().split('-')[0] === base);
    if (match) return match.code;
  }
  return 'en-US';
}
