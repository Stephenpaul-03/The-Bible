import React from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootParamList } from '@/navigation/types';
import { SettingsModal } from '../settings/SettingsModal';
import { DesignText as Text } from '@/components/DesignText';
import { AppButton as Button } from '../i18n/controls';
import { useAppLanguage } from '../i18n/AppLanguageProvider';
import { useBible } from '../bible/BibleProvider';
import type { Translation } from '../bible/model';
import { readerData } from '../bible/readerData';
import { findStudyBible, type StudyPassage } from './passage';
import { studyReference, type StudyItem } from './model';
export function StudyUnavailableModal({ visible, source, passage, onDismiss, onOpen, onEdit }: {
  visible: boolean; source: StudyItem; passage: StudyPassage | null; onDismiss: () => void;
  onOpen: (item: StudyItem) => void; onEdit: () => void;
}) {
  const { t } = useAppLanguage(), { translations, personal, select } = useBible();
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const pendingAction = React.useRef<(() => void) | null>(null);
  const [fallback, setFallback] = React.useState<{ targetId: string | null; source: StudyItem; translations: Translation[]; bible: StudyPassage | null } | null>(null);
  React.useEffect(() => {
    if (!visible) return;
    let alive = true;
    void findStudyBible(source, translations, personal.defaultTranslation, { books: readerData.books, chapter: (translationId, bookId, chapter) => readerData.chapter({ translationId, bookId, chapter }) }).then(bible => {
      if (alive) setFallback({ targetId: personal.defaultTranslation, source, translations, bible });
    });
    return () => { alive = false; };
  }, [visible, source, translations, personal.defaultTranslation]);
  const checked = fallback?.targetId === personal.defaultTranslation && fallback.source === source && fallback.translations === translations;
  const bible = checked ? fallback.bible : null;
  const issue = passage?.issue ?? 'missingBible';
  const cancel = () => { pendingAction.current = null; onDismiss(); };
  return <SettingsModal visible={visible} title={t('study.unavailableTitle')} onDismiss={cancel} onHidden={() => { const action = pendingAction.current; pendingAction.current = null; action?.(); }} zIndex={1500}>
    <Text variant="titleMedium">{studyReference(passage?.item ?? source)}</Text>
    <Text>{t(`study.reason.${issue}`, { bible: passage?.bibleName ?? source.translation, book: passage?.item.bookName ?? source.bookName, chapter: source.reference.chapter, verse: source.reference.verse })}</Text>
    <Text>{t(!checked ? 'study.checkingBibles' : bible ? 'study.recoveryHelp' : 'study.recoveryImport', { reference: studyReference(source) })}</Text>
    <Button mode="contained" disabled={!checked} icon={bible ? 'book-open-variant' : 'file-import-outline'} onPress={() => {
      pendingAction.current = () => {
        if (bible) { select(bible.item.reference.translationId); onOpen(bible.item); }
        else navigation.navigate('Library');
      };
      onDismiss();
    }}>{bible ? t('study.switchBible', { bible: bible.bibleName }) : t('settings.manageBibles')}</Button>
    {source.kind === 'note' ? <Button icon="note-edit-outline" onPress={() => { pendingAction.current = onEdit; onDismiss(); }}>{t('study.editNote')}</Button> : null}
    <Button onPress={cancel}>{t('common.cancel')}</Button>
  </SettingsModal>;
}
