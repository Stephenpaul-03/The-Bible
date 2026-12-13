import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Icon, useTheme } from 'react-native-paper';
import { DesignText as Text } from '@/components/DesignText';
import { EqualColumnGrid } from '@/components/EqualColumnGrid';
import { AnimatedPaperModal } from '@/components/modal/modal';
import { ModalCloseButton } from '@/components/modal/ModalCloseButton';
import { SettingsSheetHandle } from '@/components/modal/SheetHandle';
import { bookPresentation } from './bookPresentation';
import type { BookSummary, Reference } from './model';
export function ChapterPicker({ book, lastRead, onDismiss, onSelect, onHidden }: { book: BookSummary | null; lastRead?: Reference | null; onDismiss: () => void; onSelect: (chapter: number) => void; onHidden?: () => void }) {
  const theme = useTheme();
  const { t, language } = useAppLanguage();
  const retained = React.useRef(book);
  if (book) retained.current = book;
  const shown = book ?? retained.current;
  const presentation = bookPresentation(shown?.id ?? '', shown?.section);
  return <AnimatedPaperModal visible={!!book} presentation="sheet" onDismiss={onDismiss} onHidden={onHidden} contentContainerStyle={{ backgroundColor: theme.colors.background, maxHeight: '85%', overflow: 'hidden' }}>
    <SettingsSheetHandle />
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 20 }}>
      <Icon source={presentation.icon} size={32} color={theme.colors.primary} />
      <View style={{ flex: 1, gap: 4 }}><Text variant="headlineSmall" accessibilityRole="header">{shown?.name}</Text><Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{language.startsWith('en-') ? presentation.subtitle : t('bible.chooseChapter')}</Text></View>
      <ModalCloseButton label={t('bible.closeChapters')} onPress={onDismiss} />
    </View>
    <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}>
      <EqualColumnGrid items={shown?.chapters ?? []} columns={5} gap={8} keyExtractor={String} renderItem={number => {
          const selected = lastRead?.bookId === shown?.id && lastRead?.chapter === number;
          return <Pressable key={number} accessibilityRole="button" accessibilityLabel={t('bible.chapterNumber', { number })} accessibilityState={{ selected }} onPress={() => onSelect(number)} style={{ width: '100%', aspectRatio: 1, borderRadius: 16, borderWidth: selected ? 2 : 1, backgroundColor: selected ? theme.colors.primaryContainer : theme.colors.surface, borderColor: selected ? theme.colors.primary : theme.colors.outlineVariant, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: selected ? theme.colors.onPrimaryContainer : theme.colors.onSurface }}>{number}</Text></Pressable>;
      }} />
    </ScrollView>
  </AnimatedPaperModal>;
}
