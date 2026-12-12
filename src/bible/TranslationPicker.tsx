import React from 'react';
import { Button, Text } from 'react-native-paper';
import { SettingsModal } from '@/src/settings/SettingsModal';
import { useBible } from './BibleProvider';
export function TranslationPicker({ visible, selected, onDismiss, onHidden, onSelect }: { visible: boolean; selected: string | null; onDismiss: () => void; onHidden?: () => void; onSelect: (id: string) => void }) {
  const { translations } = useBible();
  return <SettingsModal title="Choose translation" visible={visible} onDismiss={onDismiss} onHidden={onHidden}>
    {!translations.length ? <Text>No Bible installed. Import one in Settings → Manage Bibles.</Text> : null}
    {translations.map(t => <Button key={t.id} mode={t.id === selected ? 'outlined' : 'text'} onPress={() => { onSelect(t.id); onDismiss(); }}>{t.name} · {t.abbreviation} · {t.language}</Button>)}
  </SettingsModal>;
}
