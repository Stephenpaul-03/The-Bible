import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import React from 'react';
import { IconButton } from 'react-native-paper';
import { AppButton as Button, AppSearchbar as Searchbar } from '@/src/i18n/controls';
import { DesignText as Text } from '@/components/DesignText';
import { SettingsModal } from '@/src/settings/SettingsModal';
import { LabelBox } from './LabelBox';
import { useStudy } from './StudyProvider';
import { filterStudyLabels, type LabelKind } from './model';
/** Selection changes belong to the unsaved note/highlight until its Save action. */
export function LabelPicker({ group, visible, selected, onChange, onDismiss, onHidden }: { group: LabelKind; visible: boolean; selected: string[]; onChange: (ids: string[]) => void; onDismiss: () => void; onHidden: () => void }) {
  const { data } = useStudy();
  const { t } = useAppLanguage();
  const [query, setQuery] = React.useState('');
  React.useEffect(() => { if (visible) setQuery(''); }, [visible, group]);
  const labels = filterStudyLabels(data, query)[group];
  const title = t(`study.${group}`);
  const searchLabel = t(`study.search.${group}`);
  return <SettingsModal forceSheet keyboardAware keyboardScroll={false} zIndex={1400} visible={visible} title={title} onDismiss={onDismiss} onHidden={onHidden} headerRight={<IconButton icon="refresh" accessibilityLabel={t('study.clearSelection')} disabled={!selected.length} onPress={() => onChange([])} />}>

    <Searchbar placeholder={searchLabel} accessibilityLabel={searchLabel} value={query} onChangeText={setQuery} />
    <LabelBox group={group} labels={labels} query={query} selected={selected} onPress={label => onChange(selected.includes(label.id) ? selected.filter(id => id !== label.id) : [...selected, label.id])} />
    <Text variant="bodySmall">{t('study.groupSearchHelp')}</Text>
    <Button mode="contained" onPress={onDismiss}>{t('common.done')}</Button>
  </SettingsModal>;
}
