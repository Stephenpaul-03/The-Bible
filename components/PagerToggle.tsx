import React from 'react';
import { useMotionEnabled } from './animations/Motion';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import type { MaterialCommunityIcons } from '@expo/vector-icons';
import { ToggleIcon, useToggleBlend } from './ToggleIcon';
import { scriptFontStyle } from '@/theme/scriptFonts';
import Animated, { cancelAnimation, runOnJS, useSharedValue, useAnimatedStyle, withTiming, type SharedValue } from 'react-native-reanimated';
export function PagerToggle({ options, position, selected, onSelect }: { options: readonly { title: string; icon: string }[]; position: SharedValue<number>; selected: number; onSelect: (index: number) => void }) {
  const theme = useTheme();
  const [width, setWidth] = React.useState(0);
  const step = Math.max(0, width - 8) / options.length;
  const origin = useSharedValue(0), dragging = useSharedValue(false), suppressPressUntil = useSharedValue(0);
  const motion = useMotionEnabled();
  const pan = Gesture.Pan().enabled(step > 0 && options.length > 1).activeOffsetX([-6, 6]).failOffsetY([-16, 16])
    .onBegin(() => { suppressPressUntil.value = 0; })
    .onStart(() => { cancelAnimation(position); origin.value = position.value; dragging.value = true; })
    .onUpdate(event => { position.value = Math.max(0, Math.min(options.length - 1, origin.value + event.translationX / step)); })
    .onEnd((_event, success) => {
      // A cancelled pan can still deliver onEnd. Keep the committed tab in that case.
      if (!success) return;
      // On web, a Pressable can also fire on release of the same pan.
      suppressPressUntil.value = Date.now() + 200;
      dragging.value = false;
      const next = Math.round(position.value);
      position.value = withTiming(next, { duration: motion ? 180 : 0 });
      runOnJS(onSelect)(next);
    })
    .onFinalize(() => {
      if (!dragging.value) return;
      dragging.value = false;
      suppressPressUntil.value = Date.now() + 200;
      position.value = withTiming(selected, { duration: motion ? 180 : 0 });
    });
  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: Math.max(0, Math.min(options.length - 1, position.value)) * step }] }));
  return <GestureDetector gesture={pan}><View accessibilityRole="tablist" onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ flexDirection: 'row', padding: 4, borderRadius: 28, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.outlineVariant }}>
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 4, top: 4, bottom: 4, width: step, borderRadius: 24, backgroundColor: theme.colors.primary }, indicator]} />
    {options.map((option, index) => <PagerOption key={option.title} option={option} index={index} position={position} selected={selected === index} onPress={() => {
      if (Date.now() >= suppressPressUntil.value) onSelect(index);
    }} />)}
  </View></GestureDetector>;
}

function PagerOption({ option, index, position, selected, onPress }: { option: { title: string; icon: string }; index: number; position: SharedValue<number>; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const icon = option.icon as React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  const textStyle = [{ fontFamily: 'Figtree-700', flexShrink: 1 }, scriptFontStyle(option.title, true)];
  const blend = useToggleBlend(position, index);
  return <Pressable accessibilityRole="tab" accessibilityLabel={option.title} accessibilityState={{ selected }} onPress={onPress} style={{ flex: 1, minHeight: 48, padding: 10, gap: 8, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
    <ToggleIcon name={icon} size={20} colors={[colors.onSurfaceVariant, colors.onPrimary]} blend={blend} />
    <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexShrink: 1, minWidth: 0 }}>
      <Animated.View style={blend.inactive}><Text numberOfLines={1} adjustsFontSizeToFit style={[textStyle, { color: colors.onSurfaceVariant }]}>{option.title}</Text></Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, blend.active]}><Text numberOfLines={1} adjustsFontSizeToFit style={[textStyle, { color: colors.onPrimary }]}>{option.title}</Text></Animated.View>
    </View>
  </Pressable>;
}
