import React from 'react';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useMotionEnabled } from './Motion';

/** Immediate entrance for content in a sheet or a loaded chapter; no route-transition wait. */
export function StaggerItem({ children, index = 0 }: { children: React.ReactNode; index?: number }) {
  const enabled = useMotionEnabled();
  return <Animated.View entering={enabled ? FadeInDown.duration(220).delay(Math.min(index, 8) * 24) : undefined}>{children}</Animated.View>;
}
