import React from 'react';
import { Pressable, View } from 'react-native';
import { Icon, Text, useTheme } from 'react-native-paper';
import Animated, { FadeIn, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useMotionEnabled } from '@/components/animations/Motion';
import type { StudyKind } from './model';
export const studySections = [
  { kind: 'bookmark', title: 'Bookmarks', icon: 'bookmark-outline' },
  { kind: 'highlight', title: 'Highlights', icon: 'marker' },
  { kind: 'note', title: 'Notes', icon: 'note-text-outline' },
] as const;
export function StudyHeader({ selected, onSelect }: { selected: StudyKind; onSelect: (kind: StudyKind) => void }) {
  const [width, setWidth] = React.useState(0);
  return <View accessibilityRole="tablist" onLayout={e => setWidth(e.nativeEvent.layout.width)} style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
    {studySections.map(section => <HeaderTab key={section.kind} {...section} active={selected === section.kind} width={width > 0 ? selected === section.kind ? Math.max(48, width - 108) : 48 : 48} onPress={() => onSelect(section.kind)} />)}
  </View>;
}
function HeaderTab({ title, icon, active, width, onPress }: { title: string; icon: string; active: boolean; width: number; onPress: () => void }) {
  const { colors } = useTheme(), motion = useMotionEnabled();
  const style = useAnimatedStyle(() => ({ width: withTiming(width, { duration: motion ? 220 : 0 }), height: withTiming(active ? 58 : 44, { duration: motion ? 220 : 0 }), marginBottom: withTiming(active ? -1 : 8, { duration: motion ? 220 : 0 }) }));
  return <Animated.View style={[{ overflow: 'visible' }, style]}>
    <Pressable accessibilityRole="tab" accessibilityLabel={title} accessibilityState={{ selected: active }} onPress={onPress} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: active ? 12 : 0, backgroundColor: active ? colors.surface : colors.background, borderWidth: 1, borderBottomWidth: active ? 0 : 1, borderColor: colors.outlineVariant, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderBottomLeftRadius: active ? 0 : 18, borderBottomRightRadius: active ? 0 : 18 }}>
      <Icon source={icon} size={22} color={active ? colors.primary : colors.onSurfaceVariant} />
      {active ? <Animated.View entering={motion ? FadeIn.duration(160) : undefined} style={{ flexShrink: 1 }}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ fontFamily: 'Figtree-800', fontSize: 19, color: colors.onSurface }}>{title}</Text></Animated.View> : null}
      {active ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: -2, height: 3, backgroundColor: colors.surface }} /> : null}
    </Pressable>
  </Animated.View>;
}
