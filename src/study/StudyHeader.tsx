import React from 'react';
import { Pressable, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { useMotionEnabled } from '@/components/animations/Motion';
import { expandingTabGeometry, expandingTabWeight } from '@/components/expandingTabGeometry';
import { TypingTitle } from '@/components/layout/AppBar';
import { studyFallbackWeight, studyHeaderWeight } from './headerMotion';
import type { StudyKind } from './model';
const AnimatedIcon = Animated.createAnimatedComponent(MaterialCommunityIcons);
export const studySections = [
  { kind: 'bookmark', title: 'Bookmarks', icon: 'bookmark-outline' },
  { kind: 'highlight', title: 'Highlights', icon: 'marker' },
  { kind: 'note', title: 'Notes', icon: 'note-text-outline' },
] as const;
export function StudyHeader({ selected, onSelect, position, studyPageIndex, enabled, fallbackTitle }: { selected: StudyKind; onSelect: (kind: StudyKind) => void; position: SharedValue<number>; studyPageIndex: number; enabled: boolean; fallbackTitle: string }) {
  const [width, setWidth] = React.useState(0);
  const motion = useMotionEnabled();
  const selectedIndex = studySections.findIndex(section => section.kind === selected);
  const selection = useSharedValue(selectedIndex);
  React.useLayoutEffect(() => { selection.value = motion ? withTiming(selectedIndex, { duration: 220 }) : selectedIndex; }, [selectedIndex, selection, motion]);
  const fallback = useAnimatedStyle(() => ({ opacity: studyFallbackWeight(position.value, studyPageIndex) }));
  return <View style={{ flex: 1, minWidth: 0 }}>
    <Animated.View pointerEvents="none" aria-hidden={enabled} accessibilityElementsHidden={enabled} importantForAccessibility={enabled ? 'no-hide-descendants' : 'auto'} style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, justifyContent: 'center', opacity: enabled ? 0 : 1 }, fallback]}><TypingTitle title={fallbackTitle} /></Animated.View>
    <View accessibilityRole="tablist" aria-hidden={!enabled} accessibilityElementsHidden={!enabled} importantForAccessibility={enabled ? 'auto' : 'no-hide-descendants'} pointerEvents={enabled ? 'auto' : 'none'} onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ flex: 1, overflow: 'hidden', flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
      {width > 0 ? studySections.map((section, index) => <HeaderTab key={section.kind} {...section} index={index} position={position} studyPageIndex={studyPageIndex} selection={selection} initialVisible={enabled} active={selected === section.kind} width={width} onPress={() => onSelect(section.kind)} />) : null}
    </View>
  </View>;
}
function HeaderTab({ title, icon, active, width, onPress, index, position, studyPageIndex, selection, initialVisible }: { selection: SharedValue<number>; initialVisible: boolean; title: string; icon: string; active: boolean; width: number; onPress: () => void; index: number; position: SharedValue<number>; studyPageIndex: number }) {
  const { colors } = useTheme(), motion = useMotionEnabled();
  const layout = useAnimatedStyle(() => {
    const weight = expandingTabWeight(selection.value, index);
    return { width: expandingTabGeometry(width, 3, selection.value, index).width, height: 44 + 14 * weight, marginBottom: 8 - 9 * weight };
  });
  const iconColor = useAnimatedStyle(() => ({ color: interpolateColor(expandingTabWeight(selection.value, index), [0, 1], [colors.onSurfaceVariant, colors.primary]) }));
  const label = useAnimatedStyle(() => ({ opacity: expandingTabWeight(selection.value, index) }));
  const labelWidth = expandingTabGeometry(width, 3, index, index).labelWidth;
  const swipe = useAnimatedStyle(() => {
    const weight = studyHeaderWeight(position.value, studyPageIndex, index);
    return { opacity: weight, transform: [{ translateY: motion ? -8 * (1 - weight) : 0 }] };
  });
  return <Animated.View style={[{ overflow: 'visible', opacity: initialVisible ? 1 : 0 }, layout, swipe]}>
    <Pressable accessibilityRole="tab" accessibilityLabel={title} accessibilityState={{ selected: active }} onPress={onPress} style={{ flex: 1, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: 8, paddingHorizontal: 12, backgroundColor: active ? colors.surface : colors.background, borderWidth: 1, borderBottomWidth: active ? 0 : 1, borderColor: colors.outlineVariant, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderBottomLeftRadius: active ? 0 : 18, borderBottomRightRadius: active ? 0 : 18 }}>
      <AnimatedIcon name={icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']} size={22} style={iconColor} />
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 42, width: labelWidth, overflow: 'hidden' }, label]}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={{ fontFamily: 'Figtree-800', fontSize: 19, color: colors.onSurface }}>{title}</Text></Animated.View>
      {active ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: -2, height: 3, backgroundColor: colors.surface }} /> : null}
    </Pressable>
  </Animated.View>;
}
