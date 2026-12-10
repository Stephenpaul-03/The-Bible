import React from 'react';
import { Platform, Pressable, View } from 'react-native';
import { SegmentedButtons, Switch, Text, useTheme } from 'react-native-paper';
import { InlineSlider } from '@/components/InlineSlider';
import { EqualColumnGrid } from '@/components/EqualColumnGrid';
import { readerFonts } from './readerFonts';
import { NumberStepper } from '@/components/NumberStepper';
import { SheetCard } from '@/components/SheetCard';
import { SettingsModal } from '../settings/SettingsModal';
import { useBible } from './BibleProvider';
export function ReaderAppearance({ visible, onDismiss }: { visible: boolean; onDismiss: () => void }) {
  const [keepContent, setKeepContent] = React.useState(false);
  React.useEffect(() => { if (visible) setKeepContent(true); }, [visible]);
  return <SettingsModal title="Reader Preferences" visible={visible} onDismiss={onDismiss} onHidden={() => setKeepContent(false)}>
    {visible || keepContent ? <ReaderControls /> : null}
  </SettingsModal>;
}
function ReaderControls() {
  const baseTheme = useTheme();
  const theme = { ...baseTheme, colors: { ...baseTheme.colors, secondaryContainer: baseTheme.colors.primary, onSecondaryContainer: baseTheme.colors.onPrimary } };
  const { personal: { preferences: p }, preferences: update } = useBible();
  const card = { marginHorizontal: 0, marginBottom: 0, padding: 16, gap: 16 };
  return <>
    <SheetCard animate={false} sectionLabel="Appearance" theme={theme} style={card}>
      <Text>Reader Theme</Text>
      <SegmentedButtons theme={theme} value={p.theme} onValueChange={theme => update({ theme: theme as typeof p.theme })} buttons={[
        { value: 'light', label: 'Light', icon: 'weather-sunny' }, { value: 'sepia', label: 'Sepia', icon: 'book-open-page-variant' }, { value: 'dark', label: 'Dark', icon: 'weather-night' },
      ]} />
    </SheetCard>
    <SheetCard animate={false} sectionLabel="Typography" theme={theme} style={card}>
      <Text>Font</Text>
      <EqualColumnGrid items={readerFonts} columns={2} gap={8} keyExtractor={font => font.id} renderItem={font => <Pressable accessibilityRole="radio" accessibilityLabel={font.label} accessibilityState={{ checked: p.font === font.id }} onPress={() => update({ font: font.id })} style={{ padding: 14, minHeight: 50, borderRadius: 18, borderWidth: 1, borderColor: p.font === font.id ? theme.colors.primary : theme.colors.outlineVariant, backgroundColor: p.font === font.id ? theme.colors.primary : theme.colors.surface }}><Text style={{ fontFamily: font.family, color: p.font === font.id ? theme.colors.onPrimary : theme.colors.onSurface }}>{font.label}</Text></Pressable>} />
      <NumberStepper label="Font Size" value={p.size} min={14} max={36} onChange={size => update({ size })} />
      <NumberStepper label="Line Spacing" value={p.lineSpacing} min={1.2} max={2.2} step={0.1} onChange={lineSpacing => update({ lineSpacing })} />
    </SheetCard>
    <SheetCard animate={false} sectionLabel="Layout" theme={theme} style={card}>
      <SegmentedButtons theme={theme} value={p.layout} onValueChange={layout => update({ layout: layout as typeof p.layout })} buttons={[{ value: 'paragraph', label: 'Paragraph' }, { value: 'verse', label: 'Verse by Verse' }]} />
      <NumberStepper label="Paragraph Spacing" value={p.paragraphSpacing} min={0} max={40} step={2} onChange={paragraphSpacing => update({ paragraphSpacing })} />
      <Toggle label="Verse Numbers" value={p.verseNumbers} onChange={verseNumbers => update({ verseNumbers })} />
    </SheetCard>
    {Platform.OS !== 'web' ? <SheetCard animate={false} sectionLabel="Display" theme={theme} style={card}>
      <Toggle label="Keep Screen Awake" value={p.keepAwake} onChange={keepAwake => update({ keepAwake })} />
      <Toggle label="Use Device Brightness" value={p.brightness === null} onChange={useDevice => update({ brightness: useDevice ? null : 0.5 })} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Text>Brightness</Text><InlineSlider label="Reading brightness" value={p.brightness ?? 0.5} min={0.05} max={1} disabled={p.brightness === null} onChange={brightness => update({ brightness })} /><Text>{p.brightness === null ? 'Auto' : `${Math.round(p.brightness * 100)}%`}</Text></View>
    </SheetCard> : null}
  </>;
}
function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Text style={{ flex: 1 }}>{label}</Text><Switch accessibilityLabel={label} value={value} onValueChange={onChange} /></View>;
}
