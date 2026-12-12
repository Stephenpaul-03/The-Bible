import React from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Platform, Pressable } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { cancelAnimation, interpolateColor, runOnJS, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { useMotionEnabled } from '@/components/animations/Motion';
import { studyHeaderWeight } from '@/src/study/headerMotion';
import { expandingTabGeometry, expandingTabWeight } from '@/components/expandingTabGeometry';
const AnimatedIcon = Animated.createAnimatedComponent(MaterialCommunityIcons);
function label(section: string) { return /^(old testament|ot)$/i.test(section) ? 'Old Testament' : /^(new testament|nt)$/i.test(section) ? 'New Testament' : section; }
export function BibleSectionToggle({ sections, selected, onSelect, pagePosition, sectionProgress }: { pagePosition: SharedValue<number>; sectionProgress: SharedValue<number>; sections: string[]; selected: string | null; onSelect: (section: string) => void }) {
  const theme = useTheme(), motion = useMotionEnabled();
  const [width, setWidth] = React.useState(0);
  const [labelWidths, setLabelWidths] = React.useState<Record<string, number>>({});
  const fittedWidth = Math.max(80, ...sections.map(section => labelWidths[section] ?? 100)) + 44 + Math.max(0, sections.length - 1) * 46 + 8;
  const index = Math.max(0, sections.indexOf(selected ?? ''));
  const progress = sectionProgress;
  const start = useSharedValue(index), dragging = useSharedValue(false);
  React.useLayoutEffect(() => { progress.value = motion ? withTiming(index, { duration: 220 }) : index; }, [index, progress, motion]);
  const choose = (next: number) => { if (sections[next]) onSelect(sections[next]); };
  const pan = Gesture.Pan().enabled(width > 0 && sections.length > 1).activeOffsetX([-8, 8]).failOffsetY([-14, 14])
    .onStart(() => { cancelAnimation(progress); dragging.value = true; start.value = progress.value; })
    .onUpdate(event => { progress.value = Math.max(0, Math.min(sections.length - 1, start.value + event.translationX / Math.max(1, width / sections.length))); })
    .onEnd(() => { dragging.value = false; const next = Math.round(progress.value); progress.value = withTiming(next, { duration: motion ? 180 : 0 }); runOnJS(choose)(next); })
    .onFinalize(() => { if (dragging.value) { dragging.value = false; progress.value = withTiming(index, { duration: motion ? 180 : 0 }); } });
  const indicator = useAnimatedStyle(() => {
    const lower = Math.max(0, Math.min(sections.length - 1, Math.floor(progress.value)));
    const upper = Math.min(sections.length - 1, lower + 1), fraction = progress.value - lower;
    const a = expandingTabGeometry(width, sections.length, progress.value, lower, 4, 42), b = expandingTabGeometry(width, sections.length, progress.value, upper, 4, 42);
    return { left: a.left + (b.left - a.left) * fraction, width: a.width + (b.width - a.width) * fraction };
  });
  const visibility = useAnimatedStyle(() => ({ opacity: studyHeaderWeight(pagePosition.value, 2, 1) }));
  if (!sections.length) return <Animated.View style={[{ opacity: 0 }, visibility]}><Text variant="titleLarge">Bible</Text></Animated.View>;
  return <GestureDetector gesture={pan}><Animated.View accessibilityRole="tablist" accessibilityLabel="Bible testament" onLayout={e => setWidth(e.nativeEvent.layout.width - 8)} style={[{ alignSelf: 'flex-start', width: '100%', maxWidth: fittedWidth, flexDirection: 'row', alignItems: 'center', padding: 4, borderRadius: 26, height: 48, backgroundColor: theme.colors.surface, overflow: 'hidden', opacity: 0 }, visibility]}>
    {sections.map(section => <Text key={`measure:${section}`} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" pointerEvents="none" numberOfLines={1} onLayout={event => { const measured = event.nativeEvent.layout.width; setLabelWidths(current => current[section] === measured ? current : { ...current, [section]: measured }); }} style={{ position: 'absolute', alignSelf: 'flex-start', opacity: 0, fontFamily: 'Figtree-700' }}>{label(section)}</Text>)}
    {width > 0 ? <>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', marginLeft: 4, top: 4, bottom: 4, borderRadius: 22, backgroundColor: theme.colors.primary }, indicator]} />
      {sections.map((section, i) => <SectionTab key={section} section={section} index={i} count={sections.length} width={width} progress={progress} pagePosition={pagePosition} selected={index === i} onPress={() => onSelect(section)} />)}
    </> : null}
  </Animated.View></GestureDetector>;
}
function SectionTab({ section, index, count, width, progress, pagePosition, selected, onPress }: { pagePosition: SharedValue<number>; section: string; index: number; count: number; width: number; progress: SharedValue<number>; selected: boolean; onPress: () => void }) {
  const theme = useTheme(), motion = useMotionEnabled();
  const style = useAnimatedStyle(() => ({ width: expandingTabGeometry(width, count, progress.value, index, 4, 42).width }));
  const swipe = useAnimatedStyle(() => {
    const weight = studyHeaderWeight(pagePosition.value, 2, index);
    return { opacity: weight, transform: [{ translateY: motion ? -8 * (1 - weight) : 0 }] };
  });
  const iconColor = useAnimatedStyle(() => ({ color: interpolateColor(expandingTabWeight(progress.value, index), [0, 1], [theme.colors.onSurfaceVariant, theme.colors.onPrimary]) }));
  const text = useAnimatedStyle(() => ({ opacity: expandingTabWeight(progress.value, index) }));
  const labelWidth = Math.max(0, expandingTabGeometry(width, count, index, index, 4, 42).width - 44);
  const icon = /^(new testament|nt)$/i.test(section) ? 'book-open-variant' : 'book-outline';
  return <Animated.View style={[{ height: 40, marginLeft: index ? 4 : 0, overflow: 'hidden' }, style, swipe]}><Pressable accessibilityRole="tab" accessibilityLabel={section} accessibilityState={{ selected }} onPress={onPress} style={{ flex: 1, paddingLeft: 10, justifyContent: 'center' }}>
    {Platform.OS === 'web'
      ? <MaterialCommunityIcons color={selected ? theme.colors.onPrimary : theme.colors.onSurfaceVariant} name={icon} size={22} />
      : <AnimatedIcon style={iconColor} name={icon} size={22} />}
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 38, width: labelWidth, overflow: 'hidden' }, text]}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.55} style={{ fontFamily: 'Figtree-700', color: theme.colors.onPrimary }}>{label(section)}</Text></Animated.View>
  </Pressable></Animated.View>;
}
