import React from 'react';
import { Platform, View } from 'react-native';
import { SegmentedButtons, Switch, Text, useTheme } from 'react-native-paper';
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
  const theme = useTheme();
  const { personal: { preferences: p }, preferences: update } = useBible();
  const card = { marginHorizontal: 0, marginBottom: 0, padding: 16, gap: 16 };
  return <>
    <SheetCard animate={false} sectionLabel="Appearance" theme={theme} style={card}>
      <Text>Reader Theme</Text>
      <SegmentedButtons value={p.theme} onValueChange={theme => update({ theme: theme as typeof p.theme })} buttons={[
        { value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'sepia', label: 'Sepia' }, { value: 'dark', label: 'Dark' },
      ]} />
    </SheetCard>
    <SheetCard animate={false} sectionLabel="Typography" theme={theme} style={card}>
      <Text>Font</Text>
      <SegmentedButtons value={p.font} onValueChange={font => update({ font: font as typeof p.font })} buttons={[{ value: 'serif', label: 'Lora' }, { value: 'sans', label: 'Sans Serif' }]} />
      <NumberStepper label="Font Size" value={p.size} min={14} max={36} onChange={size => update({ size })} />
      <NumberStepper label="Line Spacing" value={p.lineSpacing} min={1.2} max={2.2} step={0.1} onChange={lineSpacing => update({ lineSpacing })} />
    </SheetCard>
    <SheetCard animate={false} sectionLabel="Layout" theme={theme} style={card}>
      <SegmentedButtons value={p.layout} onValueChange={layout => update({ layout: layout as typeof p.layout })} buttons={[{ value: 'paragraph', label: 'Paragraph' }, { value: 'verse', label: 'Verse by Verse' }]} />
      <NumberStepper label="Paragraph Spacing" value={p.paragraphSpacing} min={0} max={40} step={2} onChange={paragraphSpacing => update({ paragraphSpacing })} />
      <Toggle label="Verse Numbers" value={p.verseNumbers} onChange={verseNumbers => update({ verseNumbers })} />
    </SheetCard>
    {Platform.OS !== 'web' ? <SheetCard animate={false} sectionLabel="Display" theme={theme} style={card}>
      <Toggle label="Keep Screen Awake" value={p.keepAwake} onChange={keepAwake => update({ keepAwake })} />
      <Toggle label="Use Device Brightness" value={p.brightness === null} onChange={useDevice => update({ brightness: useDevice ? null : 0.5 })} />
      <NumberStepper label="Brightness" value={Math.round((p.brightness ?? 0.5) * 100)} min={5} max={100} step={5} suffix="%" disabled={p.brightness === null} onChange={value => update({ brightness: value / 100 })} />
    </SheetCard> : null}
  </>;
}
function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Text style={{ flex: 1 }}>{label}</Text><Switch accessibilityLabel={label} value={value} onValueChange={onChange} /></View>;
}
