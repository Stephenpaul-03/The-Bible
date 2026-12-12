import React from "react";
import { useStartup } from "@/src/home/startup";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { useMotionEnabled, useMotionFocus } from "./Motion";

export const MainEntranceTimeScale = React.createContext(1);

/** Enter once; only changed content can replay while the main route is visible. */
export function MainEntrance({
  children,
  index = 0,
  distance = 14,
  duration = 320,
  delay,
  replayKey,
  style,
  phase = "shell",
}: {
  children: React.ReactNode;
  index?: number;
  distance?: number;
  duration?: number;
  delay?: number;
  replayKey?: string;
  style?: StyleProp<ViewStyle>;
  phase?: "shell" | "home";
}) {
  const startup = useStartup();
  const ready = phase === "home" ? startup.contentReady : startup.revealed;
  const timeScale = React.useContext(MainEntranceTimeScale);
  const focused = useMotionFocus();
  const enabled = useMotionEnabled();
  const progress = useSharedValue(enabled ? 0 : 1);
  const entered = React.useRef(false);
  const [settled, setSettled] = React.useState(!enabled);
  const lastKey = React.useRef(replayKey);
  React.useLayoutEffect(() => {
    if (!enabled) {
      cancelAnimation(progress);
      progress.value = 1;
      setSettled(true);
      entered.current = true;
      lastKey.current = replayKey;
      return;
    }
    if (!ready) return;
    if (!focused && entered.current) {
      // Changes made in Settings should already be visible when returning.
      if (entered.current) {
        lastKey.current = replayKey;
        cancelAnimation(progress);
        progress.value = 1;
        setSettled(true);
      }
      return;
    }
    if (entered.current && lastKey.current === replayKey) return;
    entered.current = true;
    lastKey.current = replayKey;
    setSettled(false);
    cancelAnimation(progress);
    progress.value = 0;
    progress.value = withDelay(
      (delay ?? Math.min(index, 6) * 45) * timeScale,
      withTiming(1, { duration: duration * timeScale, easing: Easing.out(Easing.cubic) }),
    );

  }, [ready, focused, enabled, index, duration, delay, replayKey, progress, timeScale]);
  React.useEffect(() => {
    if (!ready || !enabled) return;
    // This is independent of navigation focus and native completion callbacks.
    const timer = setTimeout(() => { cancelAnimation(progress); progress.value = 1; setSettled(true); }, ((delay ?? Math.min(index, 6) * 45) + duration) * timeScale + 100);
    return () => clearTimeout(timer);
  }, [ready, enabled, delay, index, duration, timeScale, replayKey, progress]);
  const entrance = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * distance }],
  }));
  return <Animated.View style={[style, settled ? { opacity: 1, transform: [{ translateY: 0 }] } : entrance]}>{children}</Animated.View>;
}
