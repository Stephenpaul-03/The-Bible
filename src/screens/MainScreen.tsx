import { MainEntrance } from '@/components/animations/MainEntrance';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { RaisedActionButton } from '@/components/tabbar/BottomTabBar';
import { useBible } from '@/src/bible/BibleProvider';
import { readerData } from '@/src/bible/readerData';
import { TranslationPicker } from '@/src/bible/TranslationPicker';
import React from "react";
import { dismissAllMenus } from "@/components/menuDismissal";
import { View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Button, IconButton, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { cancelAnimation, Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { BibleSectionToggle } from "@/src/bible/BibleSectionToggle";
import { StudyHeader } from "@/src/study/StudyHeader";
import type { StudyKind } from "@/src/study/model";
import { StudyScreen } from "@/src/screens/StudyScreen";
import { AppBar } from "@/components/layout/AppBar";
import { ExpressiveTabBar } from "@/components/tabbar/ExpressiveTabBar";
import { TabletNavigationRail } from "@/components/tabbar/TabletNavigationRail";
import { useMotionEnabled } from "@/components/animations/Motion";
import { useTabletLandscape } from "@/hooks/use-tablet-landscape";
import { useInterfacePreferences } from "@/hooks/use-interface-preferences";
import { appPages, initialPageIndex } from "@/src/config/app";
import { BooksScreen } from "@/src/screens/BooksScreen";
import { HomeScreen } from "@/src/screens/HomeScreen";
import type { RootParamList } from "@/navigation/types";
import { bibleSectionSwipePosition, isBibleSectionSwipe, snapBibleSection } from '@/navigation/bibleSwipe';
import { clampSwipePosition, snapSwipeIndex } from "@/navigation/pagerGeometry";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import { useAppLanguage } from "@/src/i18n/AppLanguageProvider";

export function MainScreen() {
  const theme = useTheme<ExtendedMD3Theme>();
  const { t } = useAppLanguage();
  const routes = React.useMemo(() => appPages.map(page => ({ ...page, title: t(`navigation.${page.key}`) })), [t]);
  const { personal, translations, clearResume, select: selectTranslation } = useBible();
  const [bibleSections, setBibleSections] = React.useState<string[]>([]);
  const [bibleSection, setBibleSection] = React.useState<string | null>(null);
  const selectedBibleSection = bibleSections.includes(bibleSection ?? '') ? bibleSection : bibleSections[0] ?? null;
  const [studyKind, setStudyKind] = React.useState<StudyKind>('bookmark');
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [translationPickerOpen, setTranslationPickerOpen] = React.useState(false);
  const translation = translations.find(item => item.id === personal.defaultTranslation);
  const [resumeBookName, setResumeBookName] = React.useState('');
  const resume = personal.lastRead && translations.some(t => t.id === personal.lastRead?.translationId) ? personal.lastRead : null;
  const resumeTranslationId = resume?.translationId, resumeBookId = resume?.bookId;
  React.useEffect(() => {
    let alive = true;
    if (!resumeTranslationId || !resumeBookId) { setResumeBookName(''); return; }
    void readerData.books(resumeTranslationId).then(list => { if (alive) setResumeBookName(list.find(b => b.id === resumeBookId)?.name ?? resumeBookId); }, () => { if (alive) setResumeBookName(resumeBookId); });
    return () => { alive = false; };
  }, [resumeTranslationId, resumeBookId]);
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const { preferences } = useInterfacePreferences();
  const sidebar = useTabletLandscape();
  const insets = useSafeAreaInsets();
  const motion = useMotionEnabled();
  const [activeIndex, setActiveIndex] = React.useState(initialPageIndex);
  const [width, setWidth] = React.useState(0);
  const position = useSharedValue(initialPageIndex);
  const driving = useSharedValue(false);
  const target = useSharedValue(-1);
  const start = useSharedValue(0);
  const dragging = useSharedValue(false);
  const origin = useSharedValue(0);
  const sectionProgress = useSharedValue(0);
  const sectionStart = useSharedValue(0);
  const sectionIndex = Math.max(0, bibleSections.indexOf(selectedBibleSection ?? ''));
  const chooseSection = (index: number) => { if (bibleSections[index]) setBibleSection(bibleSections[index]); };
  const homeHeaderStyle = useAnimatedStyle(() => ({ opacity: 1 - Math.max(0, Math.min(1, (position.value - 1) / 0.3)) }));
  const bibleActionsStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, (position.value - 1.7) / 0.3)) }));
  const activeTab = appPages[activeIndex].key;
  const settle = (index: number) => {
    if (index !== activeIndex) dismissAllMenus();
    if (index !== activeIndex && bibleSections[0]) setBibleSection(bibleSections[0]);
    setActiveIndex(Math.max(0, Math.min(appPages.length - 1, index)));
  };
  const select = (key: string) => {
    dismissAllMenus();
    const index = appPages.findIndex(page => page.key === key);
    if (index < 0) return;
    cancelAnimation(position);
    driving.value = true;
    target.value = index;
    if (index !== activeIndex && bibleSections[0]) setBibleSection(bibleSections[0]);
    setActiveIndex(index);
    position.value = withTiming(index, { duration: motion ? 240 : 0, easing: Easing.out(Easing.cubic) }, () => { driving.value = false; });
  };
  const drag = Gesture.Pan().enabled(width > 0 && motion).activeOffsetX([-24, 24]).failOffsetY([-16, 16])
    .onStart(() => { runOnJS(dismissAllMenus)(); dragging.value = true; cancelAnimation(position); start.value = position.value; origin.value = Math.round(position.value); sectionStart.value = sectionIndex; driving.value = true; })
    .onUpdate(event => {
      if (isBibleSectionSwipe(origin.value, sectionStart.value, bibleSections.length, event.translationX)) {
        position.value = 2;
        sectionProgress.value = bibleSectionSwipePosition(sectionStart.value, bibleSections.length, event.translationX, width);
      } else {
        sectionProgress.value = sectionStart.value;
        position.value = clampSwipePosition(start.value - event.translationX / width, origin.value);
      }
    })
    .onEnd(event => {
      dragging.value = false;
      if (isBibleSectionSwipe(origin.value, sectionStart.value, bibleSections.length, event.translationX)) {
        const section = snapBibleSection(sectionStart.value, bibleSections.length, event.translationX, event.velocityX, width);
        sectionProgress.value = withTiming(section, { duration: motion ? 180 : 0 });
        driving.value = false;
        target.value = 2;
        runOnJS(chooseSection)(section);
        return;
      }
      const index = snapSwipeIndex(position.value, -event.velocityX / width, origin.value);
      target.value = index;
      position.value = withTiming(index, { duration: motion ? 220 : 0 }, finished => { if (finished) { driving.value = false; runOnJS(settle)(index); } });
    }).onFinalize(() => {
      if (!dragging.value) return;
      dragging.value = false;
      sectionProgress.value = withTiming(sectionStart.value, { duration: motion ? 180 : 0 });
      position.value = withTiming(origin.value, { duration: motion ? 180 : 0 }, finished => { if (finished) { driving.value = false; runOnJS(settle)(origin.value); } });
    });
  const pagerStyle = useAnimatedStyle(() => ({ transform: [{ translateX: (initialPageIndex - position.value) * width }] }));
  const openSettings = () => navigation.navigate("Settings");
  return <View style={{ flex: 1, flexDirection: sidebar && preferences.tabletNavigationSide === "right" ? "row-reverse" : "row", backgroundColor: theme.colors.background }}>
    {sidebar ? <TabletNavigationRail routes={routes} activeKey={activeTab} onSelect={select} onSettings={openSettings} side={preferences.tabletNavigationSide} /> : null}
    <View style={{ flex: 1, minWidth: 0 }}>
      <View style={{ paddingTop: insets.top, zIndex: activeTab === 'study' ? 2 : 0, paddingLeft: sidebar ? 0 : insets.left, paddingRight: sidebar ? 0 : insets.right }}>
        <AppBar titleContent={<View style={{ flex: 1, minWidth: 0 }}>
          <Animated.View pointerEvents={activeTab === 'bible' ? 'none' : 'auto'} aria-hidden={activeTab === 'bible'} style={[{ flex: 1 }, homeHeaderStyle]}><StudyHeader selected={studyKind} onSelect={setStudyKind} position={position} studyPageIndex={0} enabled={activeTab === 'study'} fallbackTitle={t('navigation.home')} /></Animated.View>
          <View pointerEvents={activeTab === 'bible' ? 'auto' : 'none'} aria-hidden={activeTab !== 'bible'} style={{ position: 'absolute', left: 0, right: translation ? 104 : 52, top: 0, bottom: 0, justifyContent: 'center', display: activeTab === 'study' ? 'none' : 'flex' }}><BibleSectionToggle sections={bibleSections} selected={selectedBibleSection} onSelect={setBibleSection} pagePosition={position} sectionProgress={sectionProgress} /></View>
          <Animated.View pointerEvents={activeTab === 'bible' ? 'auto' : 'none'} aria-hidden={activeTab !== 'bible'} style={[{ position: 'absolute', right: 0, top: 0, bottom: 0, justifyContent: 'center', opacity: 0, display: activeTab === 'study' ? 'none' : 'flex' }, bibleActionsStyle]}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>
          {translation ? <Button compact style={{ width: 44, minWidth: 44 }} contentStyle={{ height: 48 }} labelStyle={{ marginHorizontal: 0 }} accessibilityLabel={t('bible.selectTranslation')} onPress={() => setTranslationPickerOpen(true)}>{translation.abbreviation}</Button> : null}
          <IconButton style={{ margin: 0, width: 44, height: 48 }} icon={searchOpen ? 'close' : 'magnify'} accessibilityLabel={t(searchOpen ? 'bible.closeBookSearch' : 'bible.searchBooks')} onPress={() => setSearchOpen(open => !open)} />
          </View></Animated.View>
        </View>} title={routes[activeIndex].title} onSettingsPress={openSettings} />
      </View>
      <GestureDetector gesture={drag}><View style={{ flex: 1, overflow: "hidden" }} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 ? <Animated.View style={[{ flex: 1, width: width * appPages.length, flexDirection: "row", left: -initialPageIndex * width }, pagerStyle]}>
          {appPages.map((page, index) => (
            <View key={page.key} accessibilityElementsHidden={index !== activeIndex} aria-hidden={index !== activeIndex}
              importantForAccessibility={index === activeIndex ? "auto" : "no-hide-descendants"}
              style={{ width, flex: 1, justifyContent: "center", paddingBottom: sidebar ? insets.bottom : insets.bottom + 76 }}>
              {page.key === "bible" ? <BooksScreen hasResume={!!resume} searchOpen={searchOpen} active={activeTab === 'bible'} section={selectedBibleSection} onSectionsChange={setBibleSections} /> : page.key === 'study' ? <StudyScreen kind={studyKind} /> : <HomeScreen onBrowseBible={() => select('bible')} />}
            </View>
          ))}
        </Animated.View> : null}
      </View></GestureDetector>
      {!sidebar ? <View style={{ position: "absolute", bottom: insets.bottom + 10, left: 20 + insets.left, right: 20 + insets.right, alignItems: "center" }}>
        <MainEntrance delay={0} duration={260} distance={80} style={{ width: "100%", maxWidth: 560, backgroundColor: theme.colors.surface, padding: 6, borderRadius: 36 }}>
          <ExpressiveTabBar routes={routes} position={position} driving={driving} navigationTarget={target} activeTab={activeTab} onSelect={select} onSettle={settle} reduceMotion={!motion} />
        </MainEntrance>
      </View> : null}
      {resume ? <View pointerEvents="box-none" style={{ position: 'absolute', bottom: sidebar ? insets.bottom + 20 : insets.bottom + 10, left: 20 + insets.left, right: 20 + insets.right, alignItems: 'center' }}>
        <View pointerEvents="box-none" style={{ width: '100%', maxWidth: sidebar ? undefined : 560, height: sidebar ? 40 : 76 }}>
          <RaisedActionButton pagePosition={position} action={{
            label: t('bible.resume'), detail: { title: resumeBookName || resume.bookId, suffix: String(resume.chapter) },
            accessibilityLabel: t('bible.resumeReference', { book: resumeBookName || resume.bookId, chapter: resume.chapter }),
            accessibilityHint: t('bible.clearResumeHint'), onLongPress: clearResume,
            icon: props => <MaterialCommunityIcons name="book-open-page-variant" {...props} />,
            onPress: () => { readerData.prefetch(resume); navigation.navigate('Reader', resume); },
          }} visible={activeTab === 'bible'} primaryColor={theme.colors.primary} side="right" detached={sidebar} />
        </View>
      </View> : null}
      <TranslationPicker visible={translationPickerOpen} selected={personal.defaultTranslation} onDismiss={() => setTranslationPickerOpen(false)} onSelect={selectTranslation} />
    </View>
  </View>;
}
