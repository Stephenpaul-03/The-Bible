import React from 'react';
import { Pressable, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';
import Animated, { FadeIn, useAnimatedStyle, withTiming, type SharedValue } from 'react-native-reanimated';
import { useMotionEnabled } from '@/components/animations/Motion';
import { TypingTitle } from '@/components/layout/AppBar';
import { studyFallbackWeight, studyHeaderWeight } from './headerMotion';
import type { StudyKind } from './model';
export const studySections = [
  { kind: 'bookmark', title: 'Bookmarks', icon: 'bookmark-outline' },
  { kind: 'highlight', title: 'Highlights', icon: 'marker' },
  { kind: 'note', title: 'Notes', icon: 'note-text-outline' },
] as const;
export function StudyHeader({ selected, onSelect, position, studyPageIndex, enabled, fallbackTitle }: { selected: StudyKind; onSelect: (kind: StudyKind) => void; position: SharedValue<number>; studyPageIndex: number; enabled: boolean; fallbackTitle: string }) {
  const [width, setWidth] = React.useState(0);
  const fallback = useAnimatedStyle(() => ({ opacity: studyFallbackWeight(position.value, studyPageIndex) }));
  return <View style={{ flex: 1, minWidth: 0 }}>
    <Animated.View pointerEvents="none" aria-hidden={enabled} accessibilityElementsHidden={enabled} importantForAccessibility={enabled ? 'no-hide-descendants' : 'auto'} style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, justifyContent: 'center' }, fallback]}><TypingTitle title={fallbackTitle} /></Animated.View>
    <View accessibilityRole="tablist" aria-hidden={!enabled} accessibilityElementsHidden={!enabled} importantForAccessibility={enabled ? 'auto' : 'no-hide-descendants'} pointerEvents={enabled ? 'auto' : 'none'} onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
      {studySections.map((section, index) => <HeaderTab key={section.kind} {...section} index={index} position={position} studyPageIndex={studyPageIndex} active={selected === section.kind} width={width > 0 ? selected === section.kind ? Math.max(48, width - 108) : 48 : 48} onPress={() => onSelect(section.kind)} />)}
    </View>
  </View>;
}
function HeaderTab({ title, icon, active, width, onPress, index, position, studyPageIndex }: { title: string; icon: string; active: boolean; width: number; onPress: () => void; index: number; position: SharedValue<number>; studyPageIndex: number }) {
  const { colors } = useTheme(), motion = useMotionEnabled();
  const layout = useAnimatedStyle(() => ({ width: withTiming(width, { duration: motion ? 220 : 0 }), height: withTiming(active ? 58 : 44, { duration: motion ? 220 : 0 }), marginBottom: withTiming(active ? -1 : 8, { duration: motion ? 220 : 0 }) }));
  const swipe = useAnimatedStyle(() => {
    const weight = studyHeaderWeight(position.value, studyPageIndex, index);
    return { opacity: weight, transform: [{ translateY: motion ? -8 * (1 - weight) : 0 }] };
  });
  return <Animated.View style={[{ overflow: 'visible' }, layout, swipe]}>
    <Pressable accessibilityRole="tab" accessibilityLabel={title} accessibilityState={{ selected: active }} onPress={onPress} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: active ? 12 : 0, backgroundColor: active ? colors.surface : colors.background, borderWidth: 1, borderBottomWidth: active ? 0 : 1, borderColor: colors.outlineVariant, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderBottomLeftRadius: active ? 0 : 18, borderBottomRightRadius: active ? 0 : 18 }}>
      <Icon source={icon} size={22} color={active ? colors.primary : colors.onSurfaceVariant} />
      {active ? <Animated.View entering={motion ? FadeIn.duration(160) : undefined} style={{ flexShrink: 1 }}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ fontFamily: 'Figtree-800', fontSize: 19, color: colors.onSurface }}>{title}</Text></Animated.View> : null}
      {active ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: -2, height: 3, backgroundColor: colors.surface }} /> : null}
    </Pressable>
  </Animated.View>;
}
