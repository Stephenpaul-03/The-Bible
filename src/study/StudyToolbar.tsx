import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import React from 'react';
import { Keyboard, View } from 'react-native';
import { IconButton } from 'react-native-paper';
import { AppSearchbar as Searchbar } from '@/src/i18n/controls';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useMotionEnabled } from '@/components/animations/Motion';
import { OverflowMenu, type MenuAction } from '@/components/OverflowMenu';

export function StudyToolbar({ query, onQueryChange, onFilter, sortActions }: { query: string; onQueryChange: (value: string) => void; onFilter: () => void; sortActions: MenuAction[] }) {
  const [active, setActive] = React.useState(false);
  const { t } = useAppLanguage();
  const input = React.useRef<React.ElementRef<typeof Searchbar>>(null);
  const motion = useMotionEnabled();
  const progress = useSharedValue(0);
  React.useEffect(() => { progress.value = motion ? withTiming(active ? 1 : 0, { duration: 240 }) : active ? 1 : 0; }, [active, motion, progress]);
  const space = useAnimatedStyle(() => ({ paddingRight: 104 * (1 - progress.value) }));
  const close = () => { Keyboard.dismiss(); input.current?.blur(); setActive(false); onQueryChange(''); };
  return <View style={{ minHeight: 64, padding: 8 }}>
    <Animated.View style={space}><Searchbar ref={input} accessibilityLabel={t('study.searchSaved')} placeholder={t('study.search')} value={query} onChangeText={onQueryChange} onFocus={() => setActive(true)} onBlur={() => setActive(false)} onIconPress={() => input.current?.focus()} traileringIcon={active ? 'close' : undefined} onTraileringIconPress={close} traileringIconAccessibilityLabel={t('study.closeSearch')} clearAccessibilityLabel={t('common.clearSearch')} style={{ height: 48 }} inputStyle={{ minHeight: 48 }} /></Animated.View>
    <View pointerEvents={active ? 'none' : 'box-none'} accessibilityElementsHidden={active} importantForAccessibility={active ? 'no-hide-descendants' : 'auto'} aria-hidden={active} style={{ position: 'absolute', right: 8, top: 8, flexDirection: 'row' }}>
      <ToolbarAction hidden={active} index={0}><IconButton icon="filter-variant" accessibilityLabel={t('study.filter')} onPress={onFilter} style={{ margin: 0, width: 48, height: 48 }} /></ToolbarAction>
      <ToolbarAction hidden={active} index={1}><OverflowMenu exitDirection="right" icon="sort" label={t('study.sort')} actions={sortActions} /></ToolbarAction>
    </View>
  </View>;
}
function ToolbarAction({ hidden, index, children }: { hidden: boolean; index: number; children: React.ReactNode }) {
  const motion = useMotionEnabled(), progress = useSharedValue(1);
  React.useEffect(() => { progress.value = motion ? withDelay((hidden ? index : 1 - index) * 45, withTiming(hidden ? 0 : 1, { duration: 160 })) : hidden ? 0 : 1; }, [hidden, index, motion, progress]);
  const style = useAnimatedStyle(() => ({ opacity: progress.value, transform: [{ translateY: -18 * (1 - progress.value) }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}
