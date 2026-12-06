import React from 'react';
import { Keyboard, Platform, Pressable, ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Button, Icon, Searchbar, Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useStudy } from '@/src/study/StudyProvider';
import { LabelEditor, type LabelEditDraft } from '@/src/study/LabelEditor';
import { LabelBox } from '@/src/study/LabelBox';
import { filterStudyLabels, type LabelKind } from '@/src/study/model';
export function StudyLabelsScreen() {
  const { data, ready, error, reload } = useStudy(), theme = useTheme(), insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [query, setQuery] = React.useState(''), [editing, setEditing] = React.useState<LabelEditDraft | null>(null), [editorOpen, setEditorOpen] = React.useState(false);
  const edit = (draft: LabelEditDraft) => { Keyboard.dismiss(); setEditorOpen(true); setEditing(draft); };
  const filtered = filterStudyLabels(data, query);
  const ContentScroll = Platform.OS === 'web' ? ScrollView : KeyboardAwareScrollView;
  return <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingTop: insets.top }}>
    <View style={{ paddingLeft: 16 + insets.left, paddingRight: 16 + insets.right, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" disabled={editorOpen} onPress={() => navigation.goBack()} style={{ padding: 12, borderRadius: 24 }}><Icon source="arrow-left" size={24} color={theme.colors.onSurface} /></Pressable>
      <Text variant="headlineSmall" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1, fontWeight: '800' }}>Collections & Tags</Text>
    </View>
    <ContentScroll {...(Platform.OS !== 'web' ? { enabled: !editorOpen } : {})} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: insets.bottom + 24, gap: 22, width: '100%', maxWidth: 840, alignSelf: 'center' }}>
      <Searchbar placeholder="Search Collections & Tags" accessibilityLabel="Search collections and tags" value={query} onChangeText={setQuery} />
      {error ? <View><Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text><Button onPress={() => void reload()}>Retry</Button></View> : null}
      {(['collections', 'tags'] as LabelKind[]).map(group => <View key={group} style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text variant="titleLarge">{group === 'collections' ? 'Collections' : 'Tags'}</Text><Button compact icon="plus" disabled={!ready} onPress={() => edit({ group })}>Create</Button></View>
        <LabelBox group={group} labels={filtered[group]} query={query} disabled={!ready} counts={Object.fromEntries(data[group].map(label => [label.id, data.items.filter(item => (group === 'collections' ? item.collectionIds : item.tagIds).includes(label.id)).length]))} onPress={label => edit({ group, label })} />
      </View>)}
    </ContentScroll>
    <LabelEditor draft={editing} onDismiss={() => setEditing(null)} onHidden={() => setEditorOpen(false)} />
  </View>;
}
