import { MaterialCommunityIcons } from '@expo/vector-icons';
import { RaisedActionButton } from '@/components/tabbar/BottomTabBar';
import { useBible } from '@/src/bible/BibleProvider';
import { readerData } from '@/src/bible/readerData';
import { TranslationPicker } from '@/src/bible/TranslationPicker';
import React from "react";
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
import { EmptyState } from "@/components/EmptyStates";
import type { RootParamList } from "@/navigation/types";
import { clampSwipePosition, snapSwipeIndex } from "@/navigation/pagerGeometry";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";

export function MainScreen() {
  const theme = useTheme<ExtendedMD3Theme>();
  const { personal, translations, select: selectTranslation } = useBible();
  const [bibleSections, setBibleSections] = React.useState<string[]>([]);
  const [bibleSection, setBibleSection] = React.useState<string | null>(null);
  const selectedBibleSection = bibleSections.includes(bibleSection ?? '') ? bibleSection : bibleSections[0] ?? null;
  const [studyKind, setStudyKind] = React.useState<StudyKind>('bookmark');
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [switching, setSwitching] = React.useState(false);
  const translation = translations.find(t => t.id === personal.defaultTranslation);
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
  const activeTab = appPages[activeIndex].key;
  const settle = (index: number) => setActiveIndex(Math.max(0, Math.min(appPages.length - 1, index)));
  const select = (key: string) => {
    const index = appPages.findIndex(page => page.key === key);
    if (index < 0) return;
    cancelAnimation(position);
    driving.value = true;
    target.value = index;
    setActiveIndex(index);
    position.value = withTiming(index, { duration: motion ? 240 : 0, easing: Easing.out(Easing.cubic) }, () => { driving.value = false; });
  };
  const drag = Gesture.Pan().enabled(width > 0).activeOffsetX([-24, 24]).failOffsetY([-16, 16])
    .onStart(() => { dragging.value = true; cancelAnimation(position); start.value = position.value; origin.value = Math.round(position.value); driving.value = true; })
    .onUpdate(event => { position.value = clampSwipePosition(start.value - event.translationX / width, origin.value); })
    .onEnd(event => {
      dragging.value = false;
      const index = snapSwipeIndex(position.value, -event.velocityX / width, origin.value);
      target.value = index;
      position.value = withTiming(index, { duration: motion ? 220 : 0 }, finished => { if (finished) { driving.value = false; runOnJS(settle)(index); } });
    }).onFinalize(() => {
      if (!dragging.value) return;
      dragging.value = false;
      position.value = withTiming(origin.value, { duration: motion ? 180 : 0 }, finished => { if (finished) { driving.value = false; runOnJS(settle)(origin.value); } });
    });
  const pagerStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -position.value * width }] }));
  const openSettings = () => navigation.navigate("Settings");
  return <View style={{ flex: 1, flexDirection: sidebar && preferences.tabletNavigationSide === "right" ? "row-reverse" : "row", backgroundColor: theme.colors.background }}>
    {sidebar ? <TabletNavigationRail routes={appPages} activeKey={activeTab} onSelect={select} onSettings={openSettings} side={preferences.tabletNavigationSide} /> : null}
    <View style={{ flex: 1, minWidth: 0 }}>
      <View style={{ paddingTop: insets.top, zIndex: activeTab === 'study' ? 2 : 0, paddingLeft: sidebar ? 0 : insets.left, paddingRight: sidebar ? 0 : insets.right }}>
        <AppBar titleContent={activeTab === 'bible' ? <BibleSectionToggle sections={bibleSections} selected={selectedBibleSection} onSelect={setBibleSection} /> : <StudyHeader selected={studyKind} onSelect={setStudyKind} position={position} studyPageIndex={appPages.findIndex(page => page.key === 'study')} enabled={activeTab === 'study'} fallbackTitle={activeTab === 'study' ? appPages[1].title : appPages[activeIndex].title} />} title={appPages[activeIndex].title} onSettingsPress={openSettings} right={activeTab === 'bible' ? <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Button compact onPress={() => setSwitching(true)} disabled={!translation} accessibilityLabel="Select Bible translation">{translation?.abbreviation ?? 'Bible'}</Button>
          <IconButton icon={searchOpen ? 'close' : 'magnify'} accessibilityLabel={searchOpen ? 'Close book search' : 'Search books'} onPress={() => setSearchOpen(open => !open)} />
        </View> : undefined} />
      </View>
      <GestureDetector gesture={drag}><View style={{ flex: 1, overflow: "hidden" }} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 ? <Animated.View style={[{ flex: 1, width: width * appPages.length, flexDirection: "row", transform: [{ translateX: -initialPageIndex * width }] }, pagerStyle]}>
          {appPages.map((page, index) => (
            <View key={page.key} accessibilityElementsHidden={index !== activeIndex} aria-hidden={index !== activeIndex}
              importantForAccessibility={index === activeIndex ? "auto" : "no-hide-descendants"}
              style={{ width, flex: 1, justifyContent: "center", paddingBottom: sidebar ? insets.bottom : insets.bottom + 76 }}>
              {page.key === "bible" ? <BooksScreen searchOpen={searchOpen} active={activeTab === 'bible'} section={selectedBibleSection} onSectionsChange={setBibleSections} /> : page.key === 'study' ? <StudyScreen kind={studyKind} /> : <EmptyState icon={page.icon} title={page.title} subtitle="Coming soon." />}
            </View>
          ))}
        </Animated.View> : null}
      </View></GestureDetector>
      {!sidebar ? <View style={{ position: "absolute", bottom: insets.bottom + 10, left: 20 + insets.left, right: 20 + insets.right, alignItems: "center" }}>
        <View style={{ width: "100%", maxWidth: 560, backgroundColor: theme.colors.surface, padding: 6, borderRadius: 36 }}>
          <ExpressiveTabBar routes={appPages} position={position} driving={driving} navigationTarget={target} activeTab={activeTab} onSelect={select} onSettle={settle} reduceMotion={!motion} />
        </View>
      </View> : null}
      {resume ? <View pointerEvents="box-none" style={{ position: 'absolute', bottom: sidebar ? insets.bottom + 20 : insets.bottom + 10, left: 20 + insets.left, right: 20 + insets.right, alignItems: 'center' }}>
        <View pointerEvents="box-none" style={{ width: '100%', maxWidth: sidebar ? undefined : 560, height: sidebar ? 40 : 76 }}>
          <RaisedActionButton action={{ label: `Resume · ${resumeBookName || resume.bookId} ${resume.chapter}`, icon: props => <MaterialCommunityIcons name="book-open-page-variant" {...props} />, onPress: () => { readerData.prefetch(resume); navigation.navigate('Reader', resume); } }} visible={activeTab === 'bible'} primaryColor={theme.colors.primary} side="right" detached={sidebar} />
        </View>
      </View> : null}
      <TranslationPicker visible={switching} selected={personal.defaultTranslation} onDismiss={() => setSwitching(false)} onSelect={selectTranslation} />
    </View>
  </View>;
}
