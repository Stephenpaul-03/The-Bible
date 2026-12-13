import React from 'react';
import { AppButton as Button } from '@/src/i18n/controls';
import { DesignText as Text } from '@/components/DesignText';
import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import { SettingsModal } from '@/src/settings/SettingsModal';
import { useBible } from './BibleProvider';
import type { Translation } from './model';

export function TranslationPicker({ visible, selected, onDismiss, onHidden, onSelect, suggestion }: {
  visible: boolean; selected: string | null; onDismiss: () => void; onHidden?: () => void; onSelect: (id: string) => void;
  suggestion?: { language: string; translations: Translation[] };
}) {
  const { translations } = useBible();
  const { t } = useAppLanguage();
  const options = suggestion?.translations ?? translations;
  const title = suggestion ? t('bible.switchLanguageTitle', { language: suggestion.language }) : t('bible.chooseTranslation');
  return <SettingsModal title={title} visible={visible} onDismiss={onDismiss} onHidden={onHidden} forceSheet={suggestion ? true : undefined}>
    {suggestion ? <Text>{t('bible.switchLanguageDescription')}</Text> : null}
    {!options.length ? <Text>{t('bible.noTranslations')}</Text> : null}
    {options.map(translation => <Button key={translation.id} mode={suggestion || translation.id === selected ? 'outlined' : 'text'}
      onPress={() => { onSelect(translation.id); onDismiss(); }}>
      {translation.name} · {translation.abbreviation}{suggestion ? '' : ` · ${translation.language}`}
    </Button>)}
    {suggestion ? <Button onPress={onDismiss}>{t('bible.keepCurrent')}</Button> : null}
  </SettingsModal>;
}
