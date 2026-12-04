import React from 'react';
import { Platform, View } from 'react-native';
import { Switch, Text, useTheme } from 'react-native-paper';
import { SlidingPillToggle } from '@/components/SlidingPillToggle';
import { NumberStepper } from '@/components/NumberStepper';
import { SheetCard } from '@/components/SheetCard';
import { SettingsModal } from '../settings/SettingsModal';
import { useBible } from './BibleProvider';
export function ReaderAppearance({ visible, onDismiss }: { visible: boolean; onDismiss: () => void }) {
  const theme = useTheme();
  const { personal: { preferences: p }, preferences: update } = useBible();
  const color = theme.colors.primary;
  const card = { marginHorizontal: 0, marginBottom: 0, padding: 16, gap: 16 };
  return <SettingsModal title="Reader Preferences" visible={visible} onDismiss={onDismiss}>
    <SheetCard sectionLabel="Appearance" theme={theme} style={card}>
      <Text>Reader Theme</Text>
      <SlidingPillToggle value={p.theme} onChange={value => update({ theme: value })} options={[
        { key: 'system', label: 'System', icon: 'cellphone-cog', color }, { key: 'light', label: 'Light', icon: 'weather-sunny', color },
        { key: 'sepia', label: 'Sepia', icon: 'book-open-variant', color }, { key: 'dark', label: 'Dark', icon: 'weather-night', color },
      ]} />
    </SheetCard>
    <SheetCard sectionLabel="Typography" theme={theme} style={card}>
      <Text>Font</Text>
      <SlidingPillToggle value={p.font} onChange={value => update({ font: value })} options={[{ key: 'serif', label: 'Lora', icon: 'format-font', color }, { key: 'sans', label: 'Sans Serif', icon: 'format-text', color }]} />
      <NumberStepper label="Font Size" value={p.size} min={14} max={36} onChange={size => update({ size })} />
      <NumberStepper label="Line Spacing" value={p.lineSpacing} min={1.2} max={2.2} step={0.1} onChange={lineSpacing => update({ lineSpacing })} />
    </SheetCard>
    <SheetCard sectionLabel="Layout" theme={theme} style={card}>
      <SlidingPillToggle value={p.layout} onChange={value => update({ layout: value })} options={[{ key: 'paragraph', label: 'Paragraph', icon: 'format-paragraph', color }, { key: 'verse', label: 'Verse by Verse', icon: 'format-list-numbered', color }]} />
      <NumberStepper label="Paragraph Spacing" value={p.paragraphSpacing} min={0} max={40} step={2} onChange={paragraphSpacing => update({ paragraphSpacing })} />
      <Toggle label="Verse Numbers" value={p.verseNumbers} onChange={verseNumbers => update({ verseNumbers })} />
    </SheetCard>
    {Platform.OS !== 'web' ? <SheetCard sectionLabel="Display" theme={theme} style={card}>
      <Toggle label="Keep Screen Awake" value={p.keepAwake} onChange={keepAwake => update({ keepAwake })} />
      <Toggle label="Use Device Brightness" value={p.brightness === null} onChange={useDevice => update({ brightness: useDevice ? null : 0.5 })} />
      <NumberStepper label="Brightness" value={Math.round((p.brightness ?? 0.5) * 100)} min={5} max={100} step={5} suffix="%" disabled={p.brightness === null} onChange={value => update({ brightness: value / 100 })} />
    </SheetCard> : null}
  </SettingsModal>;
}
function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Text style={{ flex: 1 }}>{label}</Text><Switch accessibilityLabel={label} value={value} onValueChange={onChange} /></View>;
}
