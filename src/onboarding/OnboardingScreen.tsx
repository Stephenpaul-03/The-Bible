import React from 'react';
import { BackHandler, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Icon, IconButton, ProgressBar, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { DesignText as Text } from '@/components/DesignText';
import { EqualColumnGrid } from '@/components/EqualColumnGrid';
import { StaggerItem } from '@/components/animations/StaggerItem';
import { useMotionEnabled } from '@/components/animations/Motion';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import { appLanguages } from '@/src/i18n/language';
import { AppButton as Button } from '@/src/i18n/controls';
import { useBible } from '@/src/bible/BibleProvider';
import { THEME_PRESETS, type ThemeId } from '@/theme/presets';
import { BibleSetupStep } from './BibleSetupStep';

const steps = ['welcome', 'bible', 'language', 'accent', 'thanks'] as const;
const supportUrl = 'https://github.com/Stephenpaul-03/The-Bible';
const accentOptions = Object.entries(THEME_PRESETS) as [ThemeId, (typeof THEME_PRESETS)[ThemeId]][];
const stepEntrance = FadeIn.duration(180);
const stepLayout = LinearTransition.duration(240);

export function OnboardingScreen() {
  const { colors } = useTheme();
  const { t } = useAppLanguage();
  const insets = useSafeAreaInsets();
  const motion = useMotionEnabled();
  const [position, setPosition] = React.useState(0);
  const [busy, setBusy] = React.useState(false);
  const step = steps[position];
  const next = () => setPosition(current => Math.min(current + 1, steps.length - 1));
  const previous = React.useCallback(() => setPosition(current => Math.max(0, current - 1)), []);
  React.useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (busy) return true;
      if (position === 0) return false;
      previous();
      return true;
    });
    return () => subscription.remove();
  }, [busy, position, previous]);

  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }]}>
    <View style={styles.header}>
      {position > 0 ? <IconButton accessibilityLabel={t('common.back')} icon="arrow-left" onPress={previous} disabled={busy} style={styles.back} /> : <View style={styles.back} />}
      <View style={styles.progressTrack}>
        <ProgressBar progress={(position + 1) / steps.length} style={styles.progress}
          accessibilityLabel={t('onboarding.stepProgress', { step: position + 1, total: steps.length })} />
      </View>
      <View style={styles.back} />
    </View>
    <ScrollView key={step} style={styles.screen} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
      <Animated.View entering={motion ? stepEntrance : undefined} layout={motion ? stepLayout : undefined} style={styles.step}>
        {step === 'welcome' ? <WelcomeStep next={next} /> : null}
        {step === 'bible' ? <>
          <StepIntro title={t('onboarding.bibleTitle')} description={t('onboarding.bibleBody')} />
          <BibleSetupStep onContinue={next} onBusyChange={setBusy} />
        </> : null}
        {step === 'language' ? <LanguageStep next={next} /> : null}
        {step === 'accent' ? <AccentStep next={next} /> : null}
        {step === 'thanks' ? <ThanksStep onBusyChange={setBusy} /> : null}
      </Animated.View>
    </ScrollView>
  </KeyboardAvoidingView>;
}

function StepIntro({ title, description, icon }: { title: string; description: string; icon?: 'book-open-page-variant' | 'heart-outline' }) {
  const { colors } = useTheme();
  return <View style={styles.intro}>
    {icon ? <StaggerItem style={[styles.heroIcon, { backgroundColor: colors.primaryContainer }]}>
      <Icon source={icon} size={48} color={colors.onPrimaryContainer} />
    </StaggerItem> : null}
    <StaggerItem index={1}>
      <Text accessibilityRole="header" variant="headlineLarge" style={styles.title}>{title}</Text>
    </StaggerItem>
    <StaggerItem index={2}>
      <Text variant="bodyLarge" style={[styles.description, { color: colors.onSurfaceVariant }]}>{description}</Text>
    </StaggerItem>
  </View>;
}

function WelcomeStep({ next }: { next: () => void }) {
  const { t } = useAppLanguage();
  return <>
    <StepIntro icon="book-open-page-variant" title={t('onboarding.welcomeTitle')} description={t('onboarding.welcomeBody')} />
    <StaggerItem index={3}><Button mode="contained" icon="arrow-right" contentStyle={styles.cta} onPress={next}>{t('onboarding.getStarted')}</Button></StaggerItem>
  </>;
}

function LanguageStep({ next }: { next: () => void }) {
  const { colors } = useTheme();
  const { preference, setLanguage, t } = useAppLanguage();
  const options = [{ code: 'system', label: t('common.system') }, ...appLanguages] as const;
  return <>
    <StepIntro title={t('settings.language')} description={t('onboarding.languageBody')} />
    <View accessibilityRole="radiogroup" style={{ gap: 6 }}>
      {options.map(({ code, label }, index) => {
        const checked = preference === code;
        const foreground = checked ? colors.onPrimaryContainer : colors.onSurface;
        return <StaggerItem key={code} index={index + 2}>
          <Pressable accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ checked }} aria-checked={checked}
            onPress={() => setLanguage(code)}
            style={({ pressed }) => [styles.language, { backgroundColor: checked ? colors.primaryContainer : colors.surface, opacity: pressed ? 0.8 : 1 }]}>
            <Icon source={checked ? 'radiobox-marked' : 'radiobox-blank'} size={20} color={foreground} />
            <Text variant="titleMedium" style={{ color: foreground, flex: 1 }}>{label}</Text>
          </Pressable>
        </StaggerItem>;
      })}
    </View>
    <StaggerItem index={7}><Button mode="contained" contentStyle={styles.cta} onPress={next}>{t('onboarding.continue')}</Button></StaggerItem>
  </>;
}

function AccentStep({ next }: { next: () => void }) {
  const { colors } = useTheme();
  const { t } = useAppLanguage();
  const { themeId, setThemeId } = useAppTheme();
  return <>
    <StepIntro title={t('appearance.accents')} description={t('onboarding.accentBody')} />
    <EqualColumnGrid items={accentOptions} columns={3} gap={8} keyExtractor={([id]) => id} renderItem={([id, preset], index) => {
      const selected = themeId === id;
      return <StaggerItem index={2 + Math.floor(index / 3)}>
        <Pressable accessibilityLabel={preset.label} accessibilityRole="radio" accessibilityState={{ checked: selected }} aria-checked={selected}
          onPress={() => setThemeId(id)} style={({ pressed }) => [styles.accent, {
            backgroundColor: selected ? colors.primaryContainer : colors.surface,
            borderColor: selected ? colors.primary : colors.outlineVariant,
            opacity: pressed ? 0.8 : 1,
          }]}>
          <View style={[styles.swatch, { backgroundColor: preset.primarySeed }]}>
            {selected ? <Icon source="check" size={16} color="#fff" /> : null}
          </View>
          <Text variant="labelSmall" style={{ color: selected ? colors.onPrimaryContainer : colors.onSurface, textAlign: 'center' }}>{preset.label}</Text>
        </Pressable>
      </StaggerItem>;
    }} />
    <StaggerItem index={6}><Button mode="contained" contentStyle={styles.cta} onPress={next}>{t('onboarding.continue')}</Button></StaggerItem>
  </>;
}

function ThanksStep({ onBusyChange }: { onBusyChange: (busy: boolean) => void }) {
  const { t } = useAppLanguage();
  const { colors } = useTheme();
  const { completeOnboarding } = useBible();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const finish = async () => {
    if (busy) return;
    setBusy(true);
    onBusyChange(true);
    setError('');
    try { await completeOnboarding(); }
    catch {
      setError(t('onboarding.finishError'));
      setBusy(false);
      onBusyChange(false);
    }
  };
  return <>
    <StepIntro icon="heart-outline" title={t('onboarding.thanksTitle')} description={t('onboarding.thanksBody')} />
    {error ? <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text> : null}
    <StaggerItem index={3}><Button mode="contained" icon="home-outline" contentStyle={styles.cta} disabled={busy} onPress={() => void finish()}>{t('onboarding.goHome')}</Button></StaggerItem>
    <StaggerItem index={4}><Button icon="open-in-new" disabled={busy} onPress={() => {
      void Linking.openURL(supportUrl).catch(() => setError(t('onboarding.supportError')));
    }}>{t('onboarding.support')}</Button></StaggerItem>
  </>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: '100%' },
  header: { width: '100%', maxWidth: 544, alignSelf: 'center', paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { width: 42, height: 44, margin: 0 },
  progressTrack: { flex: 1, height: 5 },
  progress: { height: 5, borderRadius: 4 },
  scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22, paddingTop: 20, paddingBottom: 28 },
  step: { width: '100%', maxWidth: 480, gap: 20 },
  intro: { alignItems: 'center', gap: 10 },
  heroIcon: { width: 100, height: 100, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  title: { fontWeight: '800', textAlign: 'center' },
  description: { textAlign: 'center', maxWidth: 420 },
  cta: { minHeight: 50 },
  language: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18 },
  accent: { minHeight: 60, borderWidth: 1, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 5, padding: 6 },
  swatch: { width: 25, height: 25, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
