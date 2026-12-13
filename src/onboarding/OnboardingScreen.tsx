import React from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Icon, IconButton, ProgressBar, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import { DesignText as Text } from '@/components/DesignText';
import { BibleLogo, bibleLogoBackground } from '@/components/BibleLogo';
import { EqualColumnGrid } from '@/components/EqualColumnGrid';
import { EmptyState } from '@/components/EmptyStates';
import { StaggerItem } from '@/components/animations/StaggerItem';
import { useMotionEnabled } from '@/components/animations/Motion';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import { appLanguages } from '@/src/i18n/language';
import { AppButton as Button } from '@/src/i18n/controls';
import { BibleImportSheet } from '@/src/bible/BibleImportSheet';
import { useBible } from '@/src/bible/BibleProvider';
import { bundledBible, installBible } from '@/src/bible/importBible';
import { THEME_PRESETS, type ThemeId } from '@/theme/presets';
import { indicScript } from '@/theme/scriptFonts';

const steps = ['welcome', 'language', 'bible', 'accent', 'ready'] as const;
const accents = Object.entries(THEME_PRESETS) as [ThemeId, (typeof THEME_PRESETS)[ThemeId]][];
const entrance = FadeIn.duration(180);
const bundledId = 'eng-web-stable';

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
      {position > 0 ? <IconButton icon="arrow-left" accessibilityLabel={t('common.back')} disabled={busy} onPress={previous} style={styles.back} /> : <View style={styles.back} />}
      <View style={styles.track} accessible accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: steps.length, now: position + 1 }}
        accessibilityLabel={t('onboarding.stepProgress', { step: position + 1, total: steps.length })}>
        {steps.map((item, index) => <View key={item} style={[styles.segment, { backgroundColor: index <= position ? colors.primary : colors.outlineVariant }]} />)}
      </View>
      <View style={styles.back} />
    </View>
    <Animated.View key={step} entering={motion ? entrance : undefined} style={styles.screen}>
      {step === 'welcome' ? <WelcomeStep next={next} /> : null}
      {step === 'language' ? <LanguageStep next={next} /> : null}
      {step === 'bible' ? <BibleStep next={next} onBusyChange={setBusy} /> : null}
      {step === 'accent' ? <AccentStep next={next} /> : null}
      {step === 'ready' ? <ReadyStep onBusyChange={setBusy} /> : null}
    </Animated.View>
  </KeyboardAvoidingView>;
}

function Page({ children, label, onPress, centered = false, icon, disabled }: {
  children: React.ReactNode; label: string; onPress: () => void; centered?: boolean; icon?: string; disabled?: boolean;
}) {
  return <View style={styles.screen}>
    <ScrollView style={styles.screen} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.scroll, centered && styles.centered]}>
      <View style={styles.column}>{children}</View>
    </ScrollView>
    <View style={styles.footer}>
      <Button mode="contained" icon={icon} contentStyle={styles.cta} onPress={onPress} disabled={disabled}>{label}</Button>
    </View>
  </View>;
}

function Intro({ title, description, compact = false }: { title: string; description: string; compact?: boolean }) {
  const { colors } = useTheme();
  return <View style={styles.intro}>
    <StaggerItem><Text variant="headlineLarge" accessibilityRole="header"
      style={[styles.title, compact && styles.compactTitle, indicScript(title) && styles.scriptTitle]}>{title}</Text></StaggerItem>
    <StaggerItem index={1}><Text variant="bodyLarge" style={[styles.description, { color: colors.onSurfaceVariant }]}>{description}</Text></StaggerItem>
  </View>;
}

function WelcomeStep({ next }: { next: () => void }) {
  const { t } = useAppLanguage();
  const { colors } = useTheme();
  return <Page centered label={t('onboarding.getStarted')} icon="arrow-right" onPress={next}>
    <StaggerItem style={[styles.hero, { backgroundColor: bibleLogoBackground }]}>
      <BibleLogo size={78} />
    </StaggerItem>
    <Intro title={t('onboarding.welcomeTitle')} description={t('onboarding.welcomeBody')} />
    <StaggerItem index={2} style={[styles.offline, { backgroundColor: colors.surfaceVariant }]}>
      <Icon source="wifi" size={17} color={colors.onSurface} />
      <Text variant="labelMedium" style={{ flexShrink: 1 }}>{t('onboarding.offline')}</Text>
    </StaggerItem>
  </Page>;
}

function LanguageStep({ next }: { next: () => void }) {
  const { colors } = useTheme();
  const { language, preference, setLanguage, t, ready } = useAppLanguage();
  return <Page label={t('onboarding.continue')} disabled={!ready} onPress={() => {
    if (preference === 'system') setLanguage(language);
    next();
  }}>
    <Intro compact title={t('onboarding.languageTitle')} description={t('onboarding.languageBody')} />
    <View accessibilityRole="radiogroup" style={styles.options}>
      {appLanguages.map(({ code, label }, index) => {
        const checked = language === code;
        return <StaggerItem key={code} index={index + 2}>
          <Pressable accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ checked }} aria-checked={checked}
            onPress={() => setLanguage(code)} style={[styles.option, {
              backgroundColor: checked ? colors.surfaceVariant : colors.background,
              borderColor: checked ? colors.surfaceVariant : colors.outlineVariant,
            }]}>
            <Icon source={checked ? 'radiobox-marked' : 'radiobox-blank'} size={23} color={colors.onSurface} />
            <Text variant="titleMedium" style={styles.optionTitle}>{label}</Text>
          </Pressable>
        </StaggerItem>;
      })}
    </View>
  </Page>;
}

function BibleStep({ next, onBusyChange }: { next: () => void; onBusyChange: (busy: boolean) => void }) {
  const { t } = useAppLanguage();
  const { colors } = useTheme();
  const { translations, personal, select, refresh } = useBible();
  const [chosen, setChosen] = React.useState<string | null>(null);
  const [importOpen, setImportOpen] = React.useState(false);
  const [progress, setProgress] = React.useState<number | null>(null);
  const [error, setError] = React.useState('');
  const running = React.useRef(false);
  const active = chosen ?? personal.defaultTranslation ?? bundledId;
  const imported = translations.find(bible => bible.id === personal.defaultTranslation && bible.id !== bundledId);

  async function continueSetup() {
    if (running.current) return;
    if (translations.some(bible => bible.id === active)) {
      select(active);
      next();
      return;
    }
    running.current = true;
    onBusyChange(true);
    setProgress(0);
    setError('');
    try {
      await new Promise(resolve => setTimeout(resolve, 32));
      const id = await installBible(bundledBible(), setProgress);
      await refresh(id);
      next();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('onboarding.bibleError'));
    } finally {
      running.current = false;
      setProgress(null);
      onBusyChange(false);
    }
  }

  return <Page label={t('onboarding.continue')} disabled={progress !== null || importOpen} onPress={() => void continueSetup()}>
    <Intro compact title={t('onboarding.bibleTitle')} description={t('onboarding.bibleBody')} />
    {progress !== null ? <EmptyState compact icon="download-outline" title={t('bible.installingStarter')} subtitle={t('bible.preparingOffline')}>
      <View style={{ width: '100%', maxWidth: 300, gap: 8 }}>
        <ProgressBar progress={progress} accessibilityLabel={t('bible.setupProgress')} />
        <Text variant="labelMedium" style={{ textAlign: 'center' }}>{Math.round(progress * 100)}%</Text>
      </View>
    </EmptyState> : <View style={styles.options}>
      <StaggerItem index={2}>
        <BibleOption label={t('onboarding.importFile')} description={imported && active === imported.id ? imported.name : t('onboarding.importHint')}
          icon="file-download-outline" onPress={() => setImportOpen(true)} selected={!!imported && active === imported.id} />
      </StaggerItem>
      <StaggerItem index={3}>
        <BibleOption label={t('onboarding.includedBible')} description={t('onboarding.includedHint')}
          icon="book-open-variant" onPress={() => setChosen(bundledId)} selected={active === bundledId} />
      </StaggerItem>
    </View>}
    {error ? <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text> : null}
    <BibleImportSheet visible={importOpen} makeDefault onDismiss={() => setImportOpen(false)} onInstalled={() => setChosen(null)} />
  </Page>;
}

function BibleOption({ label, description, icon, onPress, selected }: {
  label: string; description: string; icon: string; onPress: () => void; selected: boolean;
}) {
  const { colors } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} aria-pressed={selected} onPress={onPress}
    style={[styles.option, styles.bibleOption, { borderColor: selected ? colors.onSurface : colors.outlineVariant }]}>
    <Icon source={icon} size={27} color={colors.onSurface} />
    <View style={styles.optionCopy}>
      <Text variant="titleMedium" style={styles.optionTitle}>{label}</Text>
      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>{description}</Text>
    </View>
    {selected ? <Icon source="check-circle" size={20} color={colors.onSurface} /> : null}
  </Pressable>;
}

function AccentStep({ next }: { next: () => void }) {
  const { colors } = useTheme();
  const { t } = useAppLanguage();
  const { themeId, setThemeId } = useAppTheme();
  return <Page label={t('onboarding.continue')} onPress={next}>
    <Intro compact title={t('onboarding.accentTitle')} description={t('onboarding.accentBody')} />
    <View accessibilityRole="radiogroup">
      <EqualColumnGrid items={accents} columns={3} gap={8} keyExtractor={([id]) => id} renderItem={([id, preset], index) => {
        const selected = themeId === id;
        return <StaggerItem index={2 + Math.floor(index / 3)}>
          <Pressable accessibilityRole="radio" accessibilityLabel={preset.label} accessibilityState={{ checked: selected }} aria-checked={selected}
            onPress={() => setThemeId(id)} style={[styles.accent, {
              backgroundColor: selected ? colors.primaryContainer : colors.background,
              borderColor: selected ? colors.primary : colors.outlineVariant,
            }]}>
            <View style={[styles.swatch, { backgroundColor: preset.primarySeed }]}>
              {selected ? <Icon source="check" size={17} color="#fff" /> : null}
            </View>
            <Text variant="labelMedium" style={{ textAlign: 'center' }}>{preset.label}</Text>
          </Pressable>
        </StaggerItem>;
      }} />
    </View>
  </Page>;
}

function ReadyStep({ onBusyChange }: { onBusyChange: (busy: boolean) => void }) {
  const { t, language } = useAppLanguage();
  const { colors } = useTheme();
  const { themeId } = useAppTheme();
  const { completeOnboarding, personal, translations } = useBible();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const accent = THEME_PRESETS[themeId];
  const bible = translations.find(item => item.id === personal.defaultTranslation);
  const languageLabel = appLanguages.find(option => option.code === language)?.label ?? language;

  async function finish() {
    if (busy) return;
    setBusy(true);
    onBusyChange(true);
    try { await completeOnboarding(); }
    catch {
      setError(t('onboarding.finishError'));
      setBusy(false);
      onBusyChange(false);
    }
  }

  return <Page centered label={t('onboarding.goHome')} icon="home-outline" disabled={busy} onPress={() => void finish()}>
    <StaggerItem style={styles.readyIcon}>
      <Icon source="book-open-blank-variant-outline" size={72} color={colors.primary} />
      <View style={[styles.readyCheck, { backgroundColor: colors.background }]}>
        <Icon source="check" size={25} color={colors.primary} />
      </View>
    </StaggerItem>
    <Intro title={t('onboarding.thanksTitle')} description={t('onboarding.thanksBody')} />
    <StaggerItem index={2} style={[styles.recap, { borderColor: colors.outlineVariant }]}>
      {bible ? <RecapRow label={t('navigation.bible')} value={bible.name} icon="book-open-variant" /> : null}
      <RecapRow label={t('settings.language')} value={languageLabel} icon="translate" divided={!!bible} />
      <RecapRow label={t('onboarding.accentLabel')} value={accent.label} swatch={accent.primarySeed} divided />
    </StaggerItem>
    {error ? <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text> : null}
  </Page>;
}

function RecapRow({ label, value, icon, swatch, divided }: { label: string; value: string; icon?: string; swatch?: string; divided?: boolean }) {
  const { colors } = useTheme();
  return <View style={[styles.recapRow, divided && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.outlineVariant }]}>
    <View style={styles.recapIcon}>
      {swatch ? <View style={[styles.recapSwatch, { backgroundColor: swatch }]} /> : <Icon source={icon ?? 'book-outline'} size={22} color={colors.onSurface} />}
    </View>
    <View style={styles.optionCopy}>
      <Text variant="titleSmall" style={styles.optionTitle}>{label}</Text>
      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>{value}</Text>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: '100%' },
  header: { width: '100%', maxWidth: 480, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 12 },
  back: { width: 42, height: 44, margin: 0 },
  track: { flex: 1, flexDirection: 'row', gap: 5 },
  segment: { flex: 1, height: 5, borderRadius: 5 },
  scroll: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 18, paddingTop: 22, paddingBottom: 18 },
  centered: { justifyContent: 'center' },
  column: { width: '100%', maxWidth: 440, gap: 22 },
  footer: { width: '100%', maxWidth: 476, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 6, paddingBottom: 12 },
  cta: { minHeight: 53 },
  intro: { gap: 8 },
  title: { alignSelf: 'center', maxWidth: 310, fontWeight: '800', textAlign: 'center', fontSize: 34, lineHeight: 38 },
  compactTitle: { maxWidth: 440, fontSize: 28, lineHeight: 33, letterSpacing: -0.8 },
  scriptTitle: { fontSize: 25, lineHeight: 34 },
  description: { alignSelf: 'center', maxWidth: 330, textAlign: 'center' },
  hero: { alignSelf: 'center', width: 105, height: 105, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  offline: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 24, gap: 7 },
  options: { gap: 8 },
  option: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 22, borderWidth: 1 },
  bibleOption: { minHeight: 77, borderRadius: 18 },
  optionTitle: { fontWeight: '800', flexShrink: 1 },
  optionCopy: { flex: 1, minWidth: 0, gap: 2 },
  accent: { minHeight: 68, padding: 6, borderWidth: 1, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 6 },
  swatch: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  readyIcon: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  readyCheck: { position: 'absolute', borderRadius: 16, paddingHorizontal: 2 },
  recap: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 14 },
  recapRow: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingVertical: 8, gap: 10 },
  recapIcon: { width: 34, alignItems: 'center' },
  recapSwatch: { width: 21, height: 21, borderRadius: 11 },
});
