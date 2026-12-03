import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { AnimatedPaperModal } from '@/components/modal/modal';
import type { BookSummary, Reference } from './model';
export function ChapterPicker({ book, lastRead, onDismiss, onSelect, onHidden }: { book: BookSummary | null; lastRead?: Reference | null; onDismiss: () => void; onSelect: (chapter: number) => void; onHidden?: () => void }) {
  const theme = useTheme();
  return <AnimatedPaperModal visible={!!book} onDismiss={onDismiss} onHidden={onHidden} contentContainerStyle={{ backgroundColor: theme.colors.surface, borderRadius: 24, padding: 20, maxHeight: '80%' }}>
    <View style={{ gap: 16, flexShrink: 1 }}>
      <Text variant="headlineSmall">{book?.name}</Text><Text>Select a chapter</Text>
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {book?.chapters.map(number => {
          const selected = lastRead?.bookId === book.id && lastRead.chapter === number;
          return <Pressable key={number} accessibilityRole="button" accessibilityLabel={`Chapter ${number}`} accessibilityState={{ selected }} onPress={() => onSelect(number)} style={{ width: 48, height: 48, borderRadius: 12, borderWidth: selected ? 2 : 1, borderColor: selected ? theme.colors.primary : theme.colors.outlineVariant, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: selected ? theme.colors.primary : theme.colors.onSurface }}>{number}</Text></Pressable>;
        })}
      </ScrollView>
    </View>
  </AnimatedPaperModal>;
}
