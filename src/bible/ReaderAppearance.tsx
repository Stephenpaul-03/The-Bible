import React from 'react';
import { Platform, View } from 'react-native';
import { Button, SegmentedButtons, Switch, Text } from 'react-native-paper';
import { SettingsModal } from '../settings/SettingsModal';
import { useBible } from './BibleProvider';
export function ReaderAppearance({ visible, onDismiss }: { visible: boolean; onDismiss: () => void }) {
  const { personal: { preferences: p }, preferences: update } = useBible();
  return <SettingsModal title="Reading appearance" visible={visible} onDismiss={onDismiss}>
    <Text>Reader theme</Text><SegmentedButtons value={p.theme} onValueChange={theme => update({ theme: theme as typeof p.theme })} buttons={['system', 'light', 'sepia', 'dark'].map(value => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} />
    <SegmentedButtons value={p.font} onValueChange={font => update({ font: font as typeof p.font })} buttons={[{ value: 'serif', label: 'Lora' }, { value: 'sans', label: 'Sans serif' }]} />
    <SegmentedButtons value={p.layout} onValueChange={layout => update({ layout: layout as typeof p.layout })} buttons={[{ value: 'paragraph', label: 'Paragraph' }, { value: 'verse', label: 'Verse by verse' }]} />
    <Stepper label="Font size" value={p.size} min={14} max={36} step={1} onChange={size => update({ size })} />
    <Stepper label="Line spacing" value={p.lineSpacing} min={1.2} max={2.2} step={0.1} onChange={lineSpacing => update({ lineSpacing })} />
    <Stepper label="Paragraph spacing" value={p.paragraphSpacing} min={0} max={40} step={2} onChange={paragraphSpacing => update({ paragraphSpacing })} />
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text>Verse numbers</Text><Switch accessibilityLabel="Verse numbers" value={p.verseNumbers} onValueChange={verseNumbers => update({ verseNumbers })} /></View>
    {Platform.OS !== 'web' ? <><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text>Keep screen awake</Text><Switch accessibilityLabel="Keep screen awake" value={p.keepAwake} onValueChange={keepAwake => update({ keepAwake })} /></View>
      <Stepper label="Reader brightness" value={Math.round((p.brightness ?? 0.5) * 100)} min={5} max={100} step={5} onChange={value => update({ brightness: value / 100 })} />
      <Button onPress={() => update({ brightness: null })}>Use device brightness</Button></> : <Text>Screen brightness and sleep are controlled by your browser and device.</Text>}
  </SettingsModal>;
}
function Stepper({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={{ flex: 1 }}>{label}: {Number(value.toFixed(2))}</Text><Button accessibilityLabel={`Decrease ${label}`} disabled={value <= min} onPress={() => onChange(Math.max(min, Number((value - step).toFixed(2))))}>−</Button><Button accessibilityLabel={`Increase ${label}`} disabled={value >= max} onPress={() => onChange(Math.min(max, Number((value + step).toFixed(2))))}>+</Button></View>;
}
