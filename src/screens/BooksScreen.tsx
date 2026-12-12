import React from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { ActivityIndicator, Button, Icon, ProgressBar, Searchbar, Text, useTheme } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootParamList } from '@/navigation/types';
import { EqualColumnGrid } from '@/components/EqualColumnGrid';
import { EmptyState } from '@/components/EmptyStates';
import { useBible } from '../bible/BibleProvider';
import { readerData } from '../bible/readerData';
import { MotionEntranceScope, MotionItem } from '@/components/animations/Motion';
import { ChapterPicker } from '../bible/ChapterPicker';
import { FlowDisclosure } from '@/components/animations/FlowDisclosure';
import { bookPresentation } from '../bible/bookPresentation';
import { bookSections, filterSectionBooks } from '../bible/bookSections';
import type { BookSummary } from '../bible/model';
export function BooksScreen({ searchOpen, active, section, onSectionsChange, hasResume }: { hasResume: boolean; searchOpen: boolean; active: boolean; section: string | null; onSectionsChange: (sections: string[]) => void }) {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const { translations, personal, ready, starterProgress, error } = useBible();
  const id = personal.defaultTranslation;
  const translation = translations.find(t => t.id === id);
  const [books, setBooks] = React.useState<BookSummary[]>([]);
  const [selected, setSelected] = React.useState<BookSummary | null>(null);
  const scroll = React.useRef<ScrollView>(null);
  const [visited, setVisited] = React.useState(active);
  React.useEffect(() => { if (active) setVisited(true); }, [active]);
  React.useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [section]);
  const pending = React.useRef<RootParamList["Reader"] | null>(null);
  const [query, setQuery] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [failure, setFailure] = React.useState<string | null>(null);
  React.useEffect(() => {
    let alive = true; setBooks([]); setFailure(null);
    if (!id) { onSectionsChange([]); return; }
    setLoading(true);
    void readerData.books(id).then(result => { if (alive) { setBooks(result); onSectionsChange(bookSections(result)); } }, e => { if (alive) setFailure(String(e)); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [id, onSectionsChange]);
  if (!ready) {
    const percent = starterProgress === null ? null : Math.round(starterProgress * 100);
    return <View style={{ flex: 1, justifyContent: 'center' }}>
      <EmptyState animate={false} icon="download-outline" title={percent === null ? 'Preparing your Bible' : 'Installing World English Bible'} subtitle="Setting up your Bible for offline reading.">
        <View style={{ width: '100%', maxWidth: 280, gap: 8 }}>
          <ProgressBar progress={starterProgress ?? 0} indeterminate={percent === null} accessibilityLabel="Bible setup progress" aria-valuenow={percent ?? undefined} />
          {percent !== null && <Text accessible={false} variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}>{percent}%</Text>}
        </View>
      </EmptyState>
    </View>;
  }
  if (loading) return <ActivityIndicator accessibilityLabel="Loading Bible books" />;
  if (!translation) return <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}><EmptyState icon="book-open-variant" title="Your Bible, offline" subtitle={error ?? 'Import a Bible to start reading. Your translations stay on this device.'} /><Button onPress={() => navigation.navigate('Library')}>Import Bible</Button></View>;
  const filtered = filterSectionBooks(books, section, searchOpen ? query : '');
  const lastRead = personal.lastRead?.translationId === id ? personal.lastRead : null;
  return <View style={{ flex: 1 }}>
    <FlowDisclosure open={searchOpen}><View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8, width: '100%', maxWidth: 760, alignSelf: 'center' }}><Searchbar accessibilityLabel="Search books" placeholder="Search Books" value={query} onChangeText={setQuery} /></View></FlowDisclosure>
    <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: filtered.length ? 'flex-start' : 'center', paddingHorizontal: 20, paddingTop: 0, paddingBottom: filtered.length ? (hasResume ? 88 : 20) : 0, gap: 12, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
      {failure ? <Text accessibilityRole="alert">{failure}</Text> : null}
      {!filtered.length ? <EmptyState icon="book-search-outline" title="No Matching Books" subtitle="Try a book name or abbreviation. Search covers every testament in this Bible." /> : <MotionEntranceScope key={`${id}:${section}`}><EqualColumnGrid items={filtered} columns={3} keyExtractor={book => book.id} renderItem={(book, index) => <MotionItem index={index + 1} active={visited || active} animateLayout={false} style={{ flex: 1 }}><Pressable accessibilityRole="button" accessibilityLabel={`${book.name}, ${book.chapters.length} chapters`} onPress={() => setSelected(book)} style={{ width: '100%', minHeight: 132, padding: 10, gap: 10, borderRadius: 24, backgroundColor: theme.colors.surface, justifyContent: 'center', alignItems: 'center' }}>
        <Icon source={bookPresentation(book.id).icon} size={30} color={theme.colors.primary} />
        <Text variant="titleSmall" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.55} style={{ textAlign: 'center', width: '100%' }}>{book.name}</Text><Text variant="bodySmall" numberOfLines={1} adjustsFontSizeToFit style={{ color: theme.colors.onSurfaceVariant }}>{book.chapters.length} chapters</Text>
      </Pressable></MotionItem>} /></MotionEntranceScope>}
    </ScrollView>
    <ChapterPicker onHidden={() => { const target = pending.current; pending.current = null; if (target) navigation.navigate("Reader", target); }} book={selected} lastRead={lastRead} onDismiss={() => setSelected(null)} onSelect={chapter => { if (!selected || !id) return; const reference = { translationId: id, bookId: selected.id, chapter }; readerData.prefetch(reference); pending.current = reference; setSelected(null); }} />
  </View>;
}
