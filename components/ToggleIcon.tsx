import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { expandingTabWeight } from './expandingTabGeometry';

export function useToggleBlend(position: SharedValue<number>, index: number) {
  const inactive = useAnimatedStyle(() => ({ opacity: 1 - expandingTabWeight(position.value, index) }));
  const active = useAnimatedStyle(() => ({ opacity: expandingTabWeight(position.value, index) }));
  return { inactive, active };
}

export function ToggleIcon({ name, size, colors, blend }: {
  name: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  size: number;
  colors: readonly [inactive: string, active: string];
  blend: ReturnType<typeof useToggleBlend>;
}) {
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
    <Animated.View style={blend.inactive}><MaterialCommunityIcons name={name} size={size} color={colors[0]} /></Animated.View>
    <Animated.View style={[StyleSheet.absoluteFill, blend.active]}><MaterialCommunityIcons name={name} size={size} color={colors[1]} /></Animated.View>
  </View>;
}
