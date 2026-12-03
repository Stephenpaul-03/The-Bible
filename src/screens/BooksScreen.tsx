import React from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { ActivityIndicator, Button, Searchbar, Text, useTheme } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootParamList } from '@/navigation/types';
import { EmptyState } from '@/components/EmptyStates';
import { useBible } from '../bible/BibleProvider';
import { repository } from '../bible/data/store';
import { ChapterPicker } from '../bible/ChapterPicker';
import { TranslationPicker } from '../bible/TranslationPicker';
import type { BookSummary } from '../bible/model';
export function BooksScreen() {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const { translations, personal, ready, error, select } = useBible();
  const id = personal.defaultTranslation;
  const translation = translations.find(t => t.id === id);
  const [books, setBooks] = React.useState<BookSummary[]>([]);
  const [selected, setSelected] = React.useState<BookSummary | null>(null);
  const [switching, setSwitching] = React.useState(false);
  const pending = React.useRef<RootParamList["Reader"] | null>(null);
  const [query, setQuery] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [failure, setFailure] = React.useState<string | null>(null);
  React.useEffect(() => {
    let alive = true; setBooks([]); setFailure(null);
    if (!id) return;
    setLoading(true);
    void repository.books(id).then(result => { if (alive) setBooks(result); }, e => { if (alive) setFailure(String(e)); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [id]);
  if (!ready || loading) return <ActivityIndicator accessibilityLabel="Loading Bible books" />;
  if (!translation) return <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}><EmptyState icon="book-open-variant" title="Your Bible, offline" subtitle={error ?? 'Import a Bible to start reading. Your translations stay on this device.'} /><Button onPress={() => navigation.navigate('Library')}>Import Bible</Button></View>;
  const filtered = books.filter(b => b.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()) || b.id.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const lastRead = personal.lastRead?.translationId === id ? personal.lastRead : null;
  return <View style={{ flex: 1 }}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 12, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
      <Button onPress={() => setSwitching(true)}>{translation.name} · {translation.abbreviation}</Button>
      {lastRead && books.some(b => b.id === lastRead.bookId && b.chapters.includes(lastRead.chapter)) ? <Button icon="book-open-page-variant" mode="outlined" onPress={() => navigation.navigate('Reader', lastRead)}>Resume {books.find(b => b.id === lastRead.bookId)?.name} {lastRead.chapter}</Button> : null}
      <Searchbar placeholder="Search books" value={query} onChangeText={setQuery} />
      {failure ? <Text accessibilityRole="alert">{failure}</Text> : null}
      {!filtered.length ? <Text>No matching books.</Text> : null}
      {[...new Set(filtered.map(b => b.section))].map(group => <View key={group} style={{ gap: 4 }}>
        <Text variant="titleMedium" accessibilityRole="header" style={{ marginVertical: 12, color: theme.colors.primary }}>{group}</Text>
        {filtered.filter(b => b.section === group).map(book => <Pressable key={book.id} accessibilityRole="button" onPress={() => setSelected(book)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderColor: theme.colors.outlineVariant }}><Text variant="bodyLarge" style={{ flex: 1 }}>{book.name}</Text><Text>{book.chapters.length} chapters</Text></Pressable>)}
      </View>)}
    </ScrollView>
    <ChapterPicker onHidden={() => { const target = pending.current; pending.current = null; if (target) navigation.navigate("Reader", target); }} book={selected} lastRead={lastRead} onDismiss={() => setSelected(null)} onSelect={chapter => { if (!selected || !id) return; const reference = { translationId: id, bookId: selected.id, chapter }; pending.current = reference; setSelected(null); }} />
    <TranslationPicker visible={switching} selected={id} onDismiss={() => setSwitching(false)} onSelect={select} />
  </View>;
}
