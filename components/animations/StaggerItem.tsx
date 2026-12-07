import React from 'react';
import type { LayoutChangeEvent } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useMotionEnabled } from './Motion';

/** Immediate entrance for content in a sheet or a loaded chapter; no route-transition wait. */
export function StaggerItem({ children, index = 0, onLayout }: { children: React.ReactNode; index?: number; onLayout?: (event: LayoutChangeEvent) => void }) {
  const enabled = useMotionEnabled();
  return <Animated.View onLayout={onLayout} entering={enabled ? FadeInDown.duration(220).delay(Math.min(index, 8) * 24) : undefined}>{children}</Animated.View>;
}
