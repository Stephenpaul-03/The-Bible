import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import React from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming, cancelAnimation } from 'react-native-reanimated';
import { useMotionEnabled } from '@/components/animations/Motion';

export function ChapterLoading({ color }: { color: string }) {
  const { t } = useAppLanguage();
  const motion = useMotionEnabled();
  const opacity = useSharedValue(0.3);
  React.useEffect(() => {
    opacity.value = motion ? withRepeat(withTiming(0.65, { duration: 650, easing: Easing.inOut(Easing.ease) }), -1, true) : 0.35;
    return () => cancelAnimation(opacity);
  }, [motion, opacity]);
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={t('bible.loadingChapter')} style={{ flex: 1, paddingHorizontal: 24, paddingTop: 20, width: '100%', maxWidth: 760, alignSelf: 'center' }}>
    <Animated.View style={[{ gap: 18 }, pulse]}>{[100, 94, 98, 84, 100, 96, 72].map((width, i) => <View key={i} style={{ width: `${width}%`, height: 12, borderRadius: 6, backgroundColor: color }} />)}</Animated.View>
  </View>;
}
