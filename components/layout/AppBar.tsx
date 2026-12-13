import React from 'react';
import { MainEntrance } from '@/components/animations/MainEntrance';
import { useStartup } from '@/src/home/startup';
import { Pressable, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { useTheme } from 'react-native-paper';
import { useMotionEnabled } from '@/components/animations/Motion';
import { DesignText as Text } from '@/components/DesignText';
import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import { indicScript } from '@/theme/scriptFonts';

export function TypingTitle({ title }: { title: string }) {
  const motion = useMotionEnabled();
  const { revealed } = useStartup();
  const [display, setDisplay] = React.useState('');
  const current = React.useRef('');
  React.useEffect(() => {
    if (!revealed) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const animate = motion && !indicScript(title) && !indicScript(current.current);
    let deleting = current.current.length > 0 && current.current !== title;
    const tick = () => {
      if (!animate) current.current = title;
      else if (deleting) {
        current.current = current.current.slice(0, -1);
        if (!current.current.length) deleting = false;
      } else current.current = title.slice(0, current.current.length + 1);
      setDisplay(current.current);
      if (current.current !== title) timer = setTimeout(tick, deleting ? 28 : 48);
    };
    tick();
    return () => clearTimeout(timer);
  }, [title, motion, revealed]);
  const { colors } = useTheme();
  return <View accessible accessibilityRole="header" accessibilityLabel={title} style={styles.titleSlot}>
    <Text accessible={false} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.title, { color: colors.primary }]}>{display || '\u200B'}</Text>
  </View>;
}

export function AppBar({ title, onSettingsPress, right, titleContent }: {
  title: string;
  onSettingsPress: () => void;
  right?: React.ReactNode;
  titleContent?: React.ReactNode;
}) {
  const { t } = useAppLanguage();
  const { colors } = useTheme();
  return <View style={[styles.row, titleContent ? { alignItems: 'stretch' } : undefined]}>
    <View style={{ flex: 1, minWidth: 0, justifyContent: 'center' }}>{titleContent ?? <TypingTitle title={title} />}</View>
    <View style={[styles.actions, { alignSelf: 'center' }]}>
      {right}
      <MainEntrance delay={200} distance={6} duration={220}><Pressable onPress={onSettingsPress} accessibilityRole="button" accessibilityLabel={t('navigation.openSettings')} hitSlop={4} style={({ pressed }) => [styles.settings, pressed && { opacity: 0.6 }]}>
        <Icon name="cog-outline" size={24} color={colors.onSurface} />
      </Pressable></MainEntrance>
    </View>
  </View>;
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, height: 64, gap: 8 },
  settings: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  titleSlot: { flex: 1, minWidth: 0, justifyContent: 'center', height: 44 },
  title: { fontFamily: 'Figtree-800', fontSize: 32, lineHeight: 40, letterSpacing: -1 },
  actions: { flexDirection: 'row', alignItems: 'center', height: 48 },
});
