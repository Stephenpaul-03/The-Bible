import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import React from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { IconButton, useTheme } from 'react-native-paper';
import { AppButton as Button, AppSearchbar as Searchbar } from '@/src/i18n/controls';
import { DesignText as Text } from '@/components/DesignText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useMotionEnabled } from '@/components/animations/Motion';
import { FlowDisclosure } from '@/components/animations/FlowDisclosure';
import { SettingsPageHeader } from '@/components/layout/SettingsPageHeader';
import { PagerToggle } from '@/components/PagerToggle';
import { dismissAllMenus } from '@/components/menuDismissal';
import { useStudy } from '@/src/study/StudyProvider';
import { LabelEditor, type LabelEditDraft } from '@/src/study/LabelEditor';
import { LabelBox } from '@/src/study/LabelBox';
import { filterStudyLabels, type LabelKind } from '@/src/study/model';
const groups = ['collections', 'tags'] as const;
export function StudyLabelsScreen() {
  const { t } = useAppLanguage();
  const { data, ready, error, reload } = useStudy(), theme = useTheme(), insets = useSafeAreaInsets(), motion = useMotionEnabled();
  const navigation = useNavigation();
  const pages = [{ title: t('study.collections'), icon: 'folder-outline' }, { title: t('study.tags'), icon: 'tag-outline' }] as const;
  const [queries, setQueries] = React.useState({ collections: '', tags: '' }), [search, setSearch] = React.useState(false), [active, setActive] = React.useState(0), [width, setWidth] = React.useState(0);
  const [editing, setEditing] = React.useState<LabelEditDraft | null>(null), [editorOpen, setEditorOpen] = React.useState(false);
  const position = useSharedValue(0), origin = useSharedValue(0), dragging = useSharedValue(false);
  const select = (index: number) => { Keyboard.dismiss(); dismissAllMenus(); setActive(index); position.value = withTiming(index, { duration: motion ? 220 : 0 }); };
  const edit = (draft: LabelEditDraft) => { Keyboard.dismiss(); setEditorOpen(true); setEditing(draft); };
  const begin = () => { Keyboard.dismiss(); dismissAllMenus(); };
  const pan = Gesture.Pan().enabled(width > 0 && motion && !editorOpen).activeOffsetX([-24, 24]).failOffsetY([-16, 16])
    .onStart(() => { runOnJS(begin)(); cancelAnimation(position); origin.value = position.value; dragging.value = true; })
    .onUpdate(event => { position.value = Math.max(0, Math.min(1, origin.value - event.translationX / width)); })
    .onEnd(event => { dragging.value = false; const index = Math.round(Math.max(0, Math.min(1, position.value - event.velocityX / width * 0.12))); position.value = withTiming(index, { duration: motion ? 200 : 0 }); runOnJS(setActive)(index); })
    .onFinalize(() => { if (dragging.value) { dragging.value = false; position.value = withTiming(active, { duration: motion ? 180 : 0 }); } });
  const pagerStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -position.value * width }] }));
  const group = groups[active];
  return <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingTop: insets.top }}>
    <SettingsPageHeader title={t('settings.collections')} disabled={editorOpen} onBack={() => navigation.goBack()} right={<IconButton icon={search ? 'close' : 'magnify'} disabled={editorOpen} accessibilityLabel={t(search ? 'study.closeLabelSearch' : 'study.searchLabels')} onPress={() => { Keyboard.dismiss(); setSearch(open => !open); }} />} />
    <KeyboardAvoidingView style={{ flex: 1, marginLeft: insets.left, marginRight: insets.right }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <FlowDisclosure open={search}><View style={{ paddingHorizontal: 20, paddingBottom: 12, width: '100%', maxWidth: 840, alignSelf: 'center' }}><Searchbar placeholder={t(`study.search.${group}`)} accessibilityLabel={t(`study.search.${group}`)} value={queries[group]} onChangeText={value => setQueries(previous => ({ ...previous, [group]: value }))} /></View></FlowDisclosure>
      {error ? <View style={{ paddingHorizontal: 20 }}><Text accessibilityRole="alert" style={{ color: theme.colors.error }}>{error}</Text><Button onPress={() => void reload()}>{t('common.retry')}</Button></View> : null}
      <GestureDetector gesture={pan}><View style={{ flex: 1, overflow: 'hidden' }} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 ? <Animated.View style={[{ width: width * 2, flex: 1, flexDirection: 'row' }, pagerStyle]}>{groups.map((kind: LabelKind, index) => <View key={kind} accessibilityElementsHidden={active !== index} importantForAccessibility={active === index ? 'auto' : 'no-hide-descendants'} aria-hidden={active !== index} style={{ width, paddingHorizontal: 20, paddingBottom: 12 }}><View style={{ flex: 1, width: '100%', maxWidth: 840, alignSelf: 'center' }}><LabelBox bounded={false} group={kind} labels={filterStudyLabels(data, search ? queries[kind] : '')[kind]} query={search ? queries[kind] : ''} disabled={!ready} counts={Object.fromEntries(data[kind].map(label => [label.id, data.items.filter(item => (kind === 'collections' ? item.collectionIds : item.tagIds).includes(label.id)).length]))} onPress={label => edit({ group: kind, label })} /></View></View>)}</Animated.View> : null}
      </View></GestureDetector>
      <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: insets.bottom + 12, gap: 12, width: '100%', maxWidth: 840, alignSelf: 'center' }}><PagerToggle options={pages} selected={active} position={position} onSelect={select} /><Button mode="contained" icon="plus" contentStyle={{ minHeight: 52 }} disabled={!ready || editorOpen} onPress={() => edit({ group })}>{t(`study.create.${group}`)}</Button></View>
    </KeyboardAvoidingView>
    <LabelEditor draft={editing} onDismiss={() => setEditing(null)} onHidden={() => setEditorOpen(false)} />
  </View>;
}
