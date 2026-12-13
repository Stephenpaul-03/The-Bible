import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import React from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { ActivityIndicator, Icon, ProgressBar, useTheme } from 'react-native-paper';
import { AppButton as Button, AppSearchbar as Searchbar } from '@/src/i18n/controls';
import { DesignText as Text } from '@/components/DesignText';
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
  const chapterCount = (count: number) => t(count === 1 ? 'bible.chapterCountOne' : 'bible.chapterCount', { count });
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const { t, language } = useAppLanguage();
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
      <EmptyState animate={false} icon="download-outline" title={percent === null ? t('bible.preparing') : t('bible.installingStarter')} subtitle={t('bible.preparingOffline')}>
        <View style={{ width: '100%', maxWidth: 280, gap: 8 }}>
          <ProgressBar progress={starterProgress ?? 0} indeterminate={percent === null} accessibilityLabel={t('bible.setupProgress')} aria-valuenow={percent ?? undefined} />
          {percent !== null && <Text accessible={false} variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}>{percent}%</Text>}
        </View>
      </EmptyState>
    </View>;
  }
  if (loading) return <ActivityIndicator accessibilityLabel={t('bible.loadingBooks')} />;
  if (!translation) return <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}><EmptyState icon="book-open-variant" title={t('bible.offlineTitle')} subtitle={error ?? t('bible.offlineDescription')} /><Button onPress={() => navigation.navigate('Library')}>{t('bible.importBible')}</Button></View>;
  const filtered = filterSectionBooks(books, section, searchOpen ? query : '');
  const lastRead = personal.lastRead?.translationId === id ? personal.lastRead : null;
  return <View style={{ flex: 1 }}>
    <FlowDisclosure open={searchOpen}><View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8, width: '100%', maxWidth: 760, alignSelf: 'center' }}><Searchbar accessibilityLabel={t('bible.searchBooks')} placeholder={t('bible.searchBooks')} value={query} onChangeText={setQuery} /></View></FlowDisclosure>
    <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: filtered.length ? 'flex-start' : 'center', paddingHorizontal: 20, paddingTop: 0, paddingBottom: filtered.length ? (hasResume ? 88 : 20) : 0, gap: 12, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
      {failure ? <Text accessibilityRole="alert">{failure}</Text> : null}
      {!filtered.length ? <EmptyState icon="book-search-outline" title={t('bible.noMatchingBooks')} subtitle={t('bible.searchBooksHint')} /> : <MotionEntranceScope key={`${id}:${section}`}><EqualColumnGrid items={filtered} columns={3} keyExtractor={book => book.id} renderItem={(book, index) => <MotionItem index={index + 1} active={visited || active} animateLayout={false} style={{ flex: 1 }}><Pressable accessibilityRole="button" accessibilityLabel={t('bible.bookWithChapterCount', { book: book.name, chapters: chapterCount(book.chapters.length) })} onPress={() => setSelected(book)} style={{ width: '100%', minHeight: 132, padding: 10, gap: 10, borderRadius: 24, backgroundColor: theme.colors.surface, justifyContent: 'center', alignItems: 'center' }}>
        <Icon source={bookPresentation(book.id).icon} size={30} color={theme.colors.primary} />
        <Text variant="titleSmall" numberOfLines={book.name.includes(' ') ? 2 : 1} adjustsFontSizeToFit minimumFontScale={0.8}
          style={{ textAlign: 'center', width: '100%', fontSize: book.name.length > 10 ? 12 : undefined }}>{book.name}</Text>
        <Text variant="bodySmall" numberOfLines={1} adjustsFontSizeToFit style={{ color: theme.colors.onSurfaceVariant }}>
          {language === 'ta' ? t('bible.chapterCountCompact', { count: book.chapters.length }) : chapterCount(book.chapters.length)}
        </Text>
      </Pressable></MotionItem>} /></MotionEntranceScope>}
    </ScrollView>
    <ChapterPicker onHidden={() => { const target = pending.current; pending.current = null; if (target) navigation.navigate("Reader", target); }} book={selected} lastRead={lastRead} onDismiss={() => setSelected(null)} onSelect={chapter => { if (!selected || !id) return; const reference = { translationId: id, bookId: selected.id, chapter }; readerData.prefetch(reference); pending.current = reference; setSelected(null); }} />
  </View>;
}
