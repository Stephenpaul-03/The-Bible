import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Icon, IconButton, Text, useTheme } from 'react-native-paper';
import { AnimatedPaperModal } from '@/components/modal/modal';
import { SettingsSheetHandle } from '@/components/modal/SheetHandle';
import { bookPresentation } from './bookPresentation';
import type { BookSummary, Reference } from './model';
export function ChapterPicker({ book, lastRead, onDismiss, onSelect, onHidden }: { book: BookSummary | null; lastRead?: Reference | null; onDismiss: () => void; onSelect: (chapter: number) => void; onHidden?: () => void }) {
  const theme = useTheme();
  const [width, setWidth] = React.useState(0);
  const retained = React.useRef(book);
  if (book) retained.current = book;
  const shown = book ?? retained.current;
  const presentation = bookPresentation(shown?.id ?? '', shown?.section);
  const columns = Math.max(1, Math.floor((width + 8) / 56));
  const size = width > 0 ? (width - (columns - 1) * 8) / columns : 48;
  return <AnimatedPaperModal visible={!!book} presentation="sheet" onDismiss={onDismiss} onHidden={onHidden} contentContainerStyle={{ backgroundColor: theme.colors.background, maxHeight: '85%', overflow: 'hidden' }}>
    <SettingsSheetHandle />
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 20 }}>
      <Icon source={presentation.icon} size={32} color={theme.colors.primary} />
      <View style={{ flex: 1, gap: 4 }}><Text variant="headlineSmall" accessibilityRole="header">{shown?.name}</Text><Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{presentation.subtitle}</Text></View>
      <IconButton icon="close" accessibilityLabel="Close chapters" onPress={onDismiss} style={{ margin: 0 }} />
    </View>
    <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24 }}>
      <View onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {shown?.chapters.map(number => {
          const selected = lastRead?.bookId === shown.id && lastRead.chapter === number;
          return <Pressable key={number} accessibilityRole="button" accessibilityLabel={`Chapter ${number}`} accessibilityState={{ selected }} onPress={() => onSelect(number)} style={{ width: size, height: size, borderRadius: 16, borderWidth: selected ? 2 : 1, backgroundColor: selected ? theme.colors.primaryContainer : theme.colors.surface, borderColor: selected ? theme.colors.primary : theme.colors.outlineVariant, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: selected ? theme.colors.onPrimaryContainer : theme.colors.onSurface }}>{number}</Text></Pressable>;
        })}
      </View>
    </ScrollView>
  </AnimatedPaperModal>;
}
