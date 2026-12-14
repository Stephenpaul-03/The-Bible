import React from 'react';
import { Image, StyleSheet, View, useWindowDimensions, type ImageSourcePropType } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import { splashGeometry, vineArt as art } from './splashGeometry';
import { scheduleOnRN } from 'react-native-worklets';

type Bounds = readonly [left: number, top: number, width: number, height: number];
type Sprout = {
  source: ImageSourcePropType;
  bounds: Bounds;
  origin: readonly [x: number, y: number];
  start: number;
  duration: number;
};

// Layer bounds and attachment points are measured on the 1050px render of vine.svg.
const branch = { source: require('@/assets/splash/vine-branch.png'), bounds: [79, 214, 888, 641] as const };
const sprouts: readonly Sprout[] = [
  { source: require('@/assets/splash/vine-left-leaf.png'), bounds: [99, 75, 420, 468], origin: [480, 516], start: 880, duration: 430 },
  { source: require('@/assets/splash/vine-right-leaf.png'), bounds: [624, 353, 373, 307], origin: [645, 378], start: 1060, duration: 430 },
  { source: require('@/assets/splash/vine-grape-stem.png'), bounds: [477, 471, 36, 189], origin: [495, 495], start: 1510, duration: 320 },
  { source: require('@/assets/splash/vine-left-grape.png'), bounds: [354, 636, 156, 156], origin: [432, 714], start: 1510, duration: 320 },
  { source: require('@/assets/splash/vine-right-grape.png'), bounds: [513, 636, 156, 156], origin: [591, 714], start: 1680, duration: 320 },
  { source: require('@/assets/splash/vine-bottom-grape.png'), bounds: [420, 792, 156, 156], origin: [498, 870], start: 1850, duration: 320 },
];
const logo = require('@/assets/images/bible-logo.png');
const drawDuration = 2200;
const retractDuration = 950;

function layerStyle([left, top, width, height]: Bounds, scale: number) {
  return { left: (left - art.left) * scale, top: (top - art.top) * scale, width: width * scale, height: height * scale };
}

function grow(time: number, start: number, duration: number) {
  'worklet';
  const progress = Math.max(0, Math.min(1, (time - start) / duration));
  return 1 - (1 - progress) ** 3;
}

function VineSprout({ layer, time, scale, color, onLoad, onError }: {
  layer: Sprout; time: SharedValue<number>; scale: number; color: string; onLoad: () => void; onError: () => void;
}) {
  const { start, duration } = layer;
  const appearance = useAnimatedStyle(() => {
    const progress = grow(time.value, start, duration);
    return { opacity: progress, transform: [{ scale: progress }] };
  });
  return <Animated.Image source={layer.source} fadeDuration={0} accessible={false} onLoad={onLoad} onError={onError}
    style={[styles.layer, layerStyle(layer.bounds, scale), { tintColor: color,
      transformOrigin: [(layer.origin[0] - layer.bounds[0]) * scale, (layer.origin[1] - layer.bounds[1]) * scale, 0] }, appearance]} />;
}

export function VineSplash({ color, animate, readyToExit, onFinished }: {
  color: string;
  animate: boolean;
  readyToExit: boolean;
  onFinished: () => void;
}) {
  const { height, width } = useWindowDimensions();
  const { size } = splashGeometry(width, height);
  return animate
    ? <AnimatedVine color={color} size={size} readyToExit={readyToExit} onFinished={onFinished} />
    : <StaticVine color={color} size={size} />;
}

function StaticVine({ color, size }: { color: string; size: number }) {
  return <Image source={logo} fadeDuration={0} accessible={false} style={{ width: size, height: size, tintColor: color }} />;
}

function AnimatedVine({ color, size, readyToExit, onFinished }: {
  color: string; size: number; readyToExit: boolean; onFinished: () => void;
}) {
  const time = useSharedValue(0);
  const loadedLayers = React.useRef(new Set<number>());
  const [loaded, setLoaded] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [drawn, setDrawn] = React.useState(false);
  const onDrawn = React.useCallback(() => setDrawn(true), []);
  const geometry = splashGeometry(size, size);
  const { scale } = geometry;
  const branchFrame = layerStyle(branch.bounds, scale);
  const branchWidth = branchFrame.width;
  const reveal = useAnimatedStyle(() => {
    const progress = Math.max(0, Math.min(1, time.value / 850));
    return { width: branchWidth * progress ** 2 * (3 - 2 * progress) };
  });

  function markLoaded(index: number) {
    loadedLayers.current.add(index);
    if (loadedLayers.current.size === sprouts.length + 1) setLoaded(true);
  }

  const onError = React.useCallback(() => {
    setFailed(true);
    onFinished();
  }, [onFinished]);

  React.useEffect(() => {
    if (!loaded || failed) return;
    time.value = withTiming(drawDuration, { duration: drawDuration, easing: Easing.linear }, finished => {
      if (finished) scheduleOnRN(onDrawn);
    });
    return () => cancelAnimation(time);
  }, [failed, loaded, onDrawn, time]);

  React.useEffect(() => {
    if (!drawn || !readyToExit || failed) return;
    time.value = withDelay(120, withTiming(0, { duration: retractDuration, easing: Easing.linear }, finished => {
      if (finished) scheduleOnRN(onFinished);
    }));
    return () => cancelAnimation(time);
  }, [drawn, failed, onFinished, readyToExit, time]);

  if (failed) return <StaticVine color={color} size={size} />;

  return <View testID="vine-mark" style={{ width: size, height: size }}>
    <View testID="vine-art" style={{ position: 'absolute', left: geometry.left, top: geometry.top, width: geometry.width, height: geometry.height }}>
    <Animated.View testID="vine-branch" style={[styles.branchMask, branchFrame, reveal]}>
      <Image source={branch.source} fadeDuration={0} accessible={false} onLoad={() => markLoaded(0)} onError={onError}
        style={[styles.layer, { left: 0, top: 0, width: branchWidth, height: branchFrame.height, tintColor: color }]} />
    </Animated.View>
    {sprouts.map((layer, index) => <VineSprout key={index} layer={layer} time={time} scale={scale} color={color}
      onLoad={() => markLoaded(index + 1)} onError={onError} />)}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  branchMask: { position: 'absolute', overflow: 'hidden' },
  layer: { position: 'absolute' },
});
