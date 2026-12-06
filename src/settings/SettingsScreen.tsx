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
import { AboutModal, InformationModal, information, supportDestinations, type InformationDestination } from "./SettingsInformation";
import { ReaderAppearance } from "@/src/bible/ReaderAppearance";
import { SettingsModal } from "./SettingsModal";

const groupedCard = { marginHorizontal: 0, marginBottom: 0 };
const displayModes = [
  { id: "light", label: "Light", icon: "weather-sunny" },
  { id: "dark", label: "Dark", icon: "weather-night" },
  { id: "system", label: "System", icon: "cellphone-cog" },
] as const;

export function SettingsScreen() {
  const theme = useTheme<ExtendedMD3Theme>();
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const insets = useSafeAreaInsets();
  const [readerOpen, setReaderOpen] = React.useState(false);
  const [panel, setPanel] = React.useState<"appearance" | "about" | null>(null);
  const [destination, setDestination] = React.useState<InformationDestination | null>(null);
  return <View style={{ flex: 1, backgroundColor: theme.colors.background, paddingTop: insets.top }}>
    <View style={{ paddingLeft: 16 + insets.left, paddingRight: 16 + insets.right, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => navigation.goBack()} style={{ padding: 12, borderRadius: 24 }}><Icon name="arrow-left" size={24} color={theme.colors.onSurface} /></Pressable>
      <Text variant="headlineSmall" accessibilityRole="header" style={{ fontWeight: '800' }}>Settings</Text>
    </View>
    <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 0, gap: 22, paddingBottom: insets.bottom + 24, width: '100%', maxWidth: 840, alignSelf: 'center' }}>
      <SettingsCardEntranceProvider>
        <SheetCard sectionLabel="Preferences" theme={theme} style={groupedCard}>
          <ActionRow label="Reader preferences" description="Scripture typography and reading appearance" icon="format-font" iconColor="#B49A5B" theme={theme} onPress={() => setReaderOpen(true)} />
          <ActionRow label="Appearance" description="Theme, accents and animations" icon="palette-outline" iconColor="#A18ADC" theme={theme} onPress={() => setPanel('appearance')} />
        </SheetCard>
        <SheetCard sectionLabel="Library" theme={theme} style={groupedCard}>
          <ActionRow label="Collections & Tags" description="Organise saved verses, highlights and notes" icon="folder-tag-outline" iconColor="#DB9868" theme={theme} onPress={() => navigation.navigate('StudyLabels')} />
          <ActionRow label="Manage Bibles" description="Installed translations and imports" icon="bookshelf" iconColor="#42B5AE" theme={theme} onPress={() => navigation.navigate('Library')} />
        </SheetCard>
        <SheetCard sectionLabel="Support" theme={theme} style={groupedCard}>
          {supportDestinations.map(item => <ActionRow key={item} {...information[item]} theme={theme} onPress={() => setDestination(item)} />)}
        </SheetCard>
        <SheetCard sectionLabel="Others" theme={theme} style={groupedCard}>
          <ActionRow label="About" description="Version information, credits, and policies" icon="information-outline" iconColor="#78A7CF" theme={theme} onPress={() => setPanel('about')} />
        </SheetCard>
      </SettingsCardEntranceProvider>
    </ScrollView>
    <SettingsModal visible={panel === 'appearance'} title="Appearance" onDismiss={() => setPanel(null)}>
      <AppearanceSettings />
    </SettingsModal>
    <ReaderAppearance visible={readerOpen} onDismiss={() => setReaderOpen(false)} />
    <AboutModal visible={panel === 'about'} onDismiss={() => setPanel(null)} dismissable={destination === null} onOpen={setDestination} />
    <InformationModal destination={destination} onDismiss={() => setDestination(null)} />
  </View>;
}
function AppearanceSettings() {
  const theme = useTheme();
  const mode = useThemeMode();
  const { themeId, setThemeId, trueBlack, setTrueBlack } = useAppTheme();
  const tablet = useTabletLayout();
  const { preferences, update } = useInterfacePreferences();
  const activeMode = mode.isFollowingSystem ? "system" : mode.mode;
  return <>
      <SheetCard sectionLabel="Main theme" theme={theme} style={{ ...groupedCard, padding: 10 }}>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {displayModes.map(option => {
            const selected = activeMode === option.id;
            return <Pressable key={option.id} accessibilityRole="button" accessibilityLabel={`${option.label} theme`}
              accessibilityState={{ selected }} onPress={() => option.id === "system" ? mode.resetToSystem() : mode.setMode(option.id)}
              style={{ flex: 1, alignItems: "center", gap: 6, paddingVertical: 12, paddingHorizontal: 8, borderRadius: 18, borderWidth: 1,
                borderColor: selected ? theme.colors.secondary : theme.colors.outlineVariant, backgroundColor: theme.colors.background }}>
              <Icon name={option.icon} size={18} color={selected ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant} />
              <Text style={{ fontSize: 12, fontWeight: selected ? "600" : "400" }}>{option.label}</Text>
            </Pressable>;
          })}
        </View>
      </SheetCard>
      <SheetCard sectionLabel="Dark Surfaces" theme={theme} style={{ ...groupedCard, padding: 12 }}>
        <ToggleRow title="AMOLED Dark Mode" icon="theme-light-dark" iconColor="#89939F" description="Use true black surfaces in dark mode" value={trueBlack} onChange={setTrueBlack} />
      </SheetCard>
      <SheetCard sectionLabel="Motion" theme={theme} style={{ ...groupedCard, padding: 12 }}>
        <ToggleRow title="Animations" icon="animation-play-outline" iconColor="#6FA9CB" description="Gentle transitions throughout the app" value={preferences.animationsEnabled} onChange={animationsEnabled => update({ animationsEnabled })} />
      </SheetCard>
      <SheetCard sectionLabel="Accent colors" theme={theme} style={{ ...groupedCard, padding: 10 }}>
        <EqualColumnGrid items={Object.entries(THEME_PRESETS) as [ThemeId, (typeof THEME_PRESETS)[ThemeId]][]} columns={3} gap={8} keyExtractor={([id]) => id} renderItem={([id, preset]) => (
            <Pressable key={id} accessibilityRole="radio" accessibilityLabel={preset.label} accessibilityState={{ checked: themeId === id }}
              aria-checked={themeId === id} onPress={() => setThemeId(id)}
              style={{ width: "100%", padding: 12, alignItems: "center", gap: 8, borderRadius: 18, borderWidth: 1,
                borderColor: themeId === id ? theme.colors.primary : theme.colors.outlineVariant,
                backgroundColor: themeId === id ? theme.colors.primaryContainer : theme.colors.background }}>
              <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: preset.primarySeed, alignItems: "center", justifyContent: "center" }}>
                {themeId === id ? <Icon name="check" size={14} color="#FFFFFF" /> : null}
              </View>
              <Text numberOfLines={1} style={{ fontSize: 12, color: themeId === id ? theme.colors.onPrimaryContainer : theme.colors.onSurface }}>{preset.label}</Text>
            </Pressable>
          )} />
      </SheetCard>
      {tablet ? <SheetCard sectionLabel="Tablet Navigation" theme={theme} style={{ ...groupedCard, padding: 12, gap: 12 }}>
        <Text>Navigation rail position</Text>
        <SegmentedButtons value={preferences.tabletNavigationSide} onValueChange={tabletNavigationSide => update({ tabletNavigationSide: tabletNavigationSide as 'left' | 'right' })} buttons={[{ value: 'left', label: 'Left' }, { value: 'right', label: 'Right' }]} />
      </SheetCard> : null}
  </>;
}
function ToggleRow({ title, description, icon, iconColor, value, onChange }: { title: string; description: string; icon?: React.ComponentProps<typeof Icon>["name"]; iconColor?: string; value: boolean; onChange: (value: boolean) => void }) {
  const theme = useTheme();
  return <View style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 8 }}>{icon ? <Icon name={icon} size={18} color={iconColor ?? theme.colors.onSurfaceVariant} /> : null}<View style={{ flex: 1, gap: 4 }}><Text variant="titleMedium">{title}</Text><Text style={{ fontSize: 12, color: theme.colors.onSurfaceVariant }}>{description}</Text></View><Switch accessibilityLabel={title} value={value} onValueChange={onChange} /></View>;
}
