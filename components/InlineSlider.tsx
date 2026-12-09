import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from 'react-native-paper';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

export function InlineSlider({ value, min = 0, max = 1, step = 0.05, onChange, disabled = false, label }: { value: number; min?: number; max?: number; step?: number; onChange: (value: number) => void; disabled?: boolean; label: string }) {
  const theme = useTheme();
  const [width, setWidth] = React.useState(0);
  const progress = useSharedValue((value - min) / (max - min));
  React.useEffect(() => { progress.value = (value - min) / (max - min); }, [value, min, max, progress]);
  const commit = (fraction: number) => onChange(Math.max(min, Math.min(max, Number((min + Math.round(fraction * (max - min) / step) * step).toFixed(3)))));
  const pan = Gesture.Pan().enabled(!disabled && width > 0).minDistance(0)
    .onBegin(event => { progress.value = Math.max(0, Math.min(1, (event.x - 12) / Math.max(1, width - 24))); })
    .onUpdate(event => { progress.value = Math.max(0, Math.min(1, (event.x - 12) / Math.max(1, width - 24))); })
    .onEnd(() => { runOnJS(commit)(progress.value); })
    .onFinalize((_event, success) => { if (!success) progress.value = (value - min) / (max - min); });
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: progress.value * Math.max(0, width - 24) }] }));
  const fill = useAnimatedStyle(() => ({ width: progress.value * Math.max(0, width - 24) }));
  return <GestureDetector gesture={pan}><Pressable accessibilityRole="adjustable" accessibilityLabel={label} accessibilityState={{ disabled }} accessibilityValue={{ min: Math.round(min * 100), max: Math.round(max * 100), now: Math.round(value * 100), text: `${Math.round(value * 100)}%` }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={event => { if (!disabled) onChange(Math.max(min, Math.min(max, value + (event.nativeEvent.actionName === 'increment' ? step : -step)))); }} onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ flex: 1, minWidth: 100, height: 48, justifyContent: 'center', opacity: disabled ? 0.4 : 1 }}>
    <View style={{ marginHorizontal: 12, height: 6, borderRadius: 3, backgroundColor: theme.colors.surfaceVariant }}><Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: theme.colors.primary }, fill]} /></View>
    <Animated.View style={[{ position: 'absolute', left: 0, width: 24, height: 24, borderRadius: 12, backgroundColor: theme.colors.primary }, thumb]} />
  </Pressable></GestureDetector>;
}
