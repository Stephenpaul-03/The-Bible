import React from 'react';
import { useLocales } from 'expo-localization';
import { useInterfacePreferences } from '@/hooks/use-interface-preferences';
import { resolveAppLanguage, type AppLanguage, type AppLanguagePreference } from './language';
import { translate, type Translate } from './messages';

const Context = React.createContext<{
  preference: AppLanguagePreference;
  language: AppLanguage;
  ready: boolean;
  setLanguage: (preference: AppLanguagePreference) => AppLanguage;
  t: Translate;
} | null>(null);

export function AppLanguageProvider({ children }: { children: React.ReactNode }) {
  const { preferences: { appLanguage: preference }, isHydrated: ready, update } = useInterfacePreferences();
  const locales = useLocales();
  const tags = React.useMemo(() => locales.map(locale => locale.languageTag), [locales]);
  const language = resolveAppLanguage(preference, tags);
  React.useEffect(() => {
    if (ready && typeof document !== 'undefined') document.documentElement.lang = language;
  }, [language, ready]);
  const t = React.useCallback<Translate>((key, values) => translate(language, key, values), [language]);
  const setLanguage = React.useCallback((appLanguage: AppLanguagePreference) => {
    update({ appLanguage });
    return resolveAppLanguage(appLanguage, tags);
  }, [tags, update]);
  const value = React.useMemo(() => ({ preference, language, ready, setLanguage, t }), [preference, language, ready, setLanguage, t]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useAppLanguage() {
  const value = React.useContext(Context);
  if (!value) throw new Error('AppLanguageProvider is required');
  return value;
}
