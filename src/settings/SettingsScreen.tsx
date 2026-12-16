import React from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { SegmentedButtons, Switch, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DesignText as Text } from "@/components/DesignText";
import { ActionRow } from "@/components/ActionRow";
import { SheetCard } from "@/components/SheetCard";
import { SettingsCardEntranceProvider } from "@/components/animations/SettingsCardEntrance";
import { useThemeMode } from "@/hooks/use-theme-mode";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useInterfacePreferences } from "@/hooks/use-interface-preferences";
import { useTabletLayout } from "@/hooks/use-tablet-layout";
import { THEME_PRESETS, type ThemeId } from "@/theme/presets";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import type { RootParamList } from "@/navigation/types";
import { EqualColumnGrid } from "@/components/EqualColumnGrid";
import { AboutModal, InformationModal, informationRow, supportDestinations, type InformationDestination } from "./SettingsInformation";
import { ReaderAppearance } from "@/src/bible/ReaderAppearance";
import { SettingsPageHeader } from "@/components/layout/SettingsPageHeader";
import { SettingsModal } from "./SettingsModal";
import { AppLanguageSheet } from "./AppLanguageSheet";
import { useAppLanguage } from "@/src/i18n/AppLanguageProvider";
import { appLanguages, bibleMatchesAppLanguage, type AppLanguage } from "@/src/i18n/language";
import { scriptFontStyle } from "@/theme/scriptFonts";
import { useBible } from "@/src/bible/BibleProvider";
import { TranslationPicker } from "@/src/bible/TranslationPicker";

import { BackupSheet } from '@/src/backup/BackupSheet';

const groupedCard = { marginHorizontal: 0, marginBottom: 0 };
const displayModes = [
  { id: "light", label: "appearance.light", icon: "weather-sunny" },
  { id: "dark", label: "appearance.dark", icon: "weather-night" },
  { id: "system", label: "common.system", icon: "cellphone-cog" },
] as const;

export function SettingsScreen() {
  const theme = useTheme<ExtendedMD3Theme>();
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const insets = useSafeAreaInsets();
  const { t, preference, language, ready } = useAppLanguage();
  const { translations, personal, select, ready: biblesReady } = useBible();
  const languageLabel = appLanguages.find(option => option.code === language)?.label ?? language;
  const rowStyle = { compactText: language === 'ta', theme };
  const [backupPanel, setBackupPanel] = React.useState<'export' | 'restore' | null>(null);
  const [readerOpen, setReaderOpen] = React.useState(false);
  const [panel, setPanel] = React.useState<"appearance" | "about" | "language" | null>(null);
  const [destination, setDestination] = React.useState<InformationDestination | null>(null);
  const pendingLanguage = React.useRef<AppLanguage | null>(null);
  const [suggestedLanguage, setSuggestedLanguage] = React.useState<AppLanguage | null>(null);
  const [suggestionClosing, setSuggestionClosing] = React.useState(false);
  const matching = suggestedLanguage ? translations.filter(bible => bibleMatchesAppLanguage(suggestedLanguage, bible.language)) : [];
  const showSuggestion = biblesReady && matching.length > 0 && !matching.some(bible => bible.id === personal.defaultTranslation);
  React.useEffect(() => {
    if (suggestedLanguage && biblesReady && !showSuggestion && !suggestionClosing) setSuggestedLanguage(null);
  }, [suggestedLanguage, biblesReady, showSuggestion, suggestionClosing]);
  return <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingTop: insets.top }}>
    <SettingsPageHeader title={t('navigation.settings')} onBack={() => navigation.goBack()} />
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 0, gap: 22, paddingBottom: insets.bottom + 24, width: '100%', maxWidth: 840, alignSelf: 'center' }}>
      <SettingsCardEntranceProvider>
        <SheetCard sectionLabel={t('settings.preferences')} theme={theme} style={groupedCard}>
          <ActionRow {...rowStyle} label={t('settings.reader')} description={t('settings.readerDescription')} icon="format-font" iconColor="#B49A5B" onPress={() => setReaderOpen(true)} />
          <ActionRow {...rowStyle} label={t('settings.appearance')} description={t('settings.appearanceDescription')} icon="palette-outline" iconColor="#A18ADC" onPress={() => setPanel('appearance')} />
          <ActionRow label={t('settings.language')} description={preference === 'system' ? t('settings.languageSystem', { language: languageLabel }) : languageLabel}
            {...rowStyle} icon="translate" iconColor="#6FA9CB" onPress={ready ? () => setPanel('language') : undefined} />
        </SheetCard>
        <SheetCard sectionLabel={t('settings.library')} theme={theme} style={groupedCard}>
          <ActionRow {...rowStyle} label={t('settings.collections')} description={t('settings.collectionsDescription')} icon="folder-multiple-outline" iconColor="#DB9868" onPress={() => navigation.navigate('StudyLabels')} />
          <ActionRow {...rowStyle} label={t('settings.manageBibles')} description={t('settings.manageBiblesDescription')} icon="bookshelf" iconColor="#42B5AE" onPress={() => navigation.navigate('Library')} />
        </SheetCard>
        <SheetCard sectionLabel={t('backup.title')} theme={theme} style={groupedCard}>
          <ActionRow {...rowStyle} label={t('backup.create')} description={t('backup.createHelp')} icon="database-export-outline" iconColor="#78A7CF" onPress={() => setBackupPanel('export')} />
          <ActionRow {...rowStyle} label={t('backup.restore')} description={t('backup.restoreHelp')} icon="database-import-outline" iconColor="#42B5AE" onPress={() => setBackupPanel('restore')} />
        </SheetCard>
        <SheetCard sectionLabel={t('settings.support')} theme={theme} style={groupedCard}>
          {supportDestinations.map(item => <ActionRow key={item} {...rowStyle} {...informationRow(item, t)} onPress={() => setDestination(item)} />)}
        </SheetCard>
        <SheetCard sectionLabel={t('settings.other')} theme={theme} style={groupedCard}>
          <ActionRow {...rowStyle} label={t('settings.about')} description={t('settings.aboutDescription')} icon="information-outline" iconColor="#78A7CF" onPress={() => setPanel('about')} />
        </SheetCard>
      </SettingsCardEntranceProvider>
    </ScrollView>
    <BackupSheet mode="export" visible={backupPanel === 'export'} onDismiss={() => setBackupPanel(null)} />
    <BackupSheet mode="restore" visible={backupPanel === 'restore'} onDismiss={() => setBackupPanel(null)} />
    <AppLanguageSheet visible={panel === 'language'} onDismiss={() => setPanel(null)}
      onLanguageChange={next => { pendingLanguage.current = next; }}
      onHidden={() => { const next = pendingLanguage.current; pendingLanguage.current = null; if (next) setSuggestedLanguage(next); }} />
    {suggestedLanguage ? <TranslationPicker visible={showSuggestion && !suggestionClosing} selected={personal.defaultTranslation}
      onDismiss={() => setSuggestionClosing(true)} onSelect={select}
      onHidden={() => { setSuggestedLanguage(null); setSuggestionClosing(false); }}
      suggestion={{ language: languageLabel, translations: matching }} /> : null}
    <SettingsModal maxHeight="98%" visible={panel === 'appearance'} title={t('settings.appearance')} onDismiss={() => setPanel(null)}>
      <AppearanceSettings />
    </SettingsModal>
    <ReaderAppearance visible={readerOpen} onDismiss={() => setReaderOpen(false)} />
    <AboutModal visible={panel === 'about'} onDismiss={() => setPanel(null)} dismissable={destination === null} onOpen={setDestination} />
    <InformationModal destination={destination} onDismiss={() => setDestination(null)} />
  </View>;
}
function AppearanceSettings() {
  const { t } = useAppLanguage();
  const theme = useTheme();
  const mode = useThemeMode();
  const { themeId, setThemeId, trueBlack, setTrueBlack } = useAppTheme();
  const tablet = useTabletLayout();
  const { preferences, update } = useInterfacePreferences();
  const activeMode = mode.isFollowingSystem ? "system" : mode.mode;
  return <>
      <SheetCard sectionLabel={t('appearance.mainTheme')} theme={theme} style={{ ...groupedCard, padding: 10 }}>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {displayModes.map(option => {
            const selected = activeMode === option.id;
            const label = t(option.label);
            const foreground = selected ? theme.colors.onSurface : theme.colors.onSurfaceVariant;
            return <Pressable key={option.id} accessibilityRole="button" accessibilityLabel={t('appearance.themeOption', { mode: label })}
              accessibilityState={{ selected }} onPress={() => option.id === "system" ? mode.resetToSystem() : mode.setMode(option.id)}
              style={{ flex: 1, alignItems: "center", gap: 6, paddingVertical: 12, paddingHorizontal: 8, borderRadius: 18, borderWidth: 1,
                borderColor: selected ? theme.colors.secondary : theme.colors.outlineVariant, backgroundColor: theme.colors.background }}>
              <Icon name={option.icon} size={18} color={foreground} />
              <Text style={{ color: foreground, fontSize: 12, textAlign: 'center', fontWeight: selected ? "600" : "400" }}>{label}</Text>
            </Pressable>;
          })}
        </View>
      </SheetCard>
      <SheetCard sectionLabel={t('appearance.darkSurfaces')} theme={theme} style={groupedCard}>
        <ToggleRow title={t('appearance.amoled')} icon="theme-light-dark" iconColor="#89939F" description={t('appearance.amoledDescription')} value={trueBlack} onChange={setTrueBlack} />
      </SheetCard>
      <SheetCard sectionLabel={t('appearance.motion')} theme={theme} style={groupedCard}>
        <ToggleRow title={t('appearance.animations')} icon="animation-play-outline" iconColor="#6FA9CB" description={t('appearance.animationsDescription')} value={preferences.animationsEnabled} onChange={animationsEnabled => update({ animationsEnabled })} />
      </SheetCard>
      <SheetCard sectionLabel={t('appearance.accents')} theme={theme} style={{ ...groupedCard, padding: 10 }}>
        <EqualColumnGrid items={Object.entries(THEME_PRESETS) as [ThemeId, (typeof THEME_PRESETS)[ThemeId]][]} columns={3} gap={8} keyExtractor={([id]) => id} renderItem={([id, preset]) => (
            <Pressable key={id} accessibilityRole="radio" accessibilityLabel={preset.label} accessibilityState={{ checked: themeId === id }}
              aria-checked={themeId === id} onPress={() => setThemeId(id)}
              style={{ width: "100%", paddingVertical: 8, paddingHorizontal: 4, alignItems: "center", gap: 4, borderRadius: 18, borderWidth: 1,
                borderColor: themeId === id ? theme.colors.primary : theme.colors.outlineVariant,
                backgroundColor: themeId === id ? theme.colors.primaryContainer : theme.colors.background }}>
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: preset.primarySeed, alignItems: "center", justifyContent: "center" }}>
                {themeId === id ? <Icon name="check" size={14} color="#FFFFFF" /> : null}
              </View>
              <Text numberOfLines={1} style={{ fontSize: 12, color: themeId === id ? theme.colors.onPrimaryContainer : theme.colors.onSurface }}>{preset.label}</Text>
            </Pressable>
          )} />
      </SheetCard>
      {tablet ? <SheetCard sectionLabel={t('appearance.tabletNavigation')} theme={theme} style={{ ...groupedCard, padding: 12, gap: 12 }}>
        <Text>{t('appearance.railPosition')}</Text>
        <SegmentedButtons value={preferences.tabletNavigationSide} onValueChange={tabletNavigationSide => update({ tabletNavigationSide: tabletNavigationSide as 'left' | 'right' })}
          buttons={(['left', 'right'] as const).map(value => {
            const label = t(`appearance.${value}`);
            return { value, label, labelStyle: scriptFontStyle(label) };
          })} />
      </SheetCard> : null}
  </>;
}
function ToggleRow({ title, description, icon, iconColor, value, onChange }: { title: string; description: string; icon?: React.ComponentProps<typeof Icon>["name"]; iconColor?: string; value: boolean; onChange: (value: boolean) => void }) {
  const theme = useTheme();
  const { language } = useAppLanguage();
  return <ActionRow compactText={language === 'ta'} label={title} description={description} icon={icon ?? 'cog-outline'} iconColor={iconColor} theme={theme} showChevron={false} rightElement={<Switch accessibilityLabel={title} value={value} onValueChange={onChange} />} />;
}
