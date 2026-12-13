import React from 'react';
import { Pressable, View } from 'react-native';
import { Icon, useTheme } from 'react-native-paper';
import { AppTextInput as TextInput } from '@/src/i18n/controls';
import { DesignText as Text } from '@/components/DesignText';
import { StaggerItem } from '@/components/animations/StaggerItem';
import { FlowDisclosure } from '@/components/animations/FlowDisclosure';
import { SheetCard } from '@/components/SheetCard';
import { useAppLanguage } from '@/src/i18n/AppLanguageProvider';
import type { BibleFileInfo } from './files';
import type { Bible } from './model';
import { completenessNotice } from './validation';

const fields = ['name', 'abbreviation', 'language', 'canon', 'versification', 'license'] as const;
type Field = typeof fields[number];
type TranslationMetadata = Pick<Bible, Field>;
const requiredFields = new Set<Field>(['name', 'abbreviation', 'language', 'canon']);

function fieldError(field: Field, value: string | undefined) {
  const text = value?.trim() ?? '';
  if (requiredFields.has(field) && !text) return 'library.required' as const;
  if (text.length > 2000) return 'library.fieldLength' as const;
}

export function hasFieldErrors(value: TranslationMetadata) {
  return fields.some(field => fieldError(field, value[field]));
}

export function normalizeFields(value: TranslationMetadata): TranslationMetadata {
  return {
    name: value.name.trim(), abbreviation: value.abbreviation.trim(), language: value.language.trim(), canon: value.canon.trim(),
    versification: value.versification.trim() || 'source', license: value.license?.trim() || undefined,
  };
}

export function ImportFileCard({ file, books }: { file: BibleFileInfo; books: Bible['books'] }) {
  const { t, language } = useAppLanguage();
  const { colors } = useTheme();
  const { chapters, verses } = React.useMemo(() => {
    let chapters = 0, verses = 0;
    for (const book of books) {
      chapters += book.chapters.length;
      for (const chapter of book.chapters) verses += chapter.verses.length;
    }
    return { chapters, verses };
  }, [books]);
  const format = file.name.includes('.') ? file.name.split('.').pop()?.toUpperCase() : null;
  const counts = [
    { count: books.length, one: 'library.bookCountOne', many: 'library.bookCount' },
    { count: chapters, one: 'bible.chapterCountOne', many: 'bible.chapterCount' },
    { count: verses, one: 'library.verseCountOne', many: 'library.verseCount' },
  ] as const;
  return <StaggerItem index={1} style={{ padding: 16, borderRadius: 18, backgroundColor: colors.surface, gap: 12 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryContainer }}>
        <Icon source="file-document-outline" size={24} color={colors.onPrimaryContainer} />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text variant="titleMedium">{file.name}</Text>
        <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>{[(file.size / 1048576).toFixed(2) + ' MB', format].filter(Boolean).join(' · ')}</Text>
      </View>
    </View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {counts.map(({ count, one, many }) => <Text key={many} variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>{t(count === 1 ? one : many, { count: count.toLocaleString(language) })}</Text>)}
    </View>
  </StaggerItem>;
}

export function ImportNotes({ warnings }: { warnings: string[] }) {
  const { t } = useAppLanguage();
  const theme = useTheme();
  const [expanded, setExpanded] = React.useState(false);
  const issues = warnings.filter(warning => warning !== completenessNotice);
  return <StaggerItem index={7}>
    <SheetCard theme={theme} animate={false} style={{ marginHorizontal: 0, marginBottom: 0, padding: 12 }}>
      <Pressable accessibilityRole="button" aria-expanded={expanded} onPress={() => setExpanded(value => !value)}
        style={{ minHeight: 44, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <Icon source="information-outline" size={22} color={theme.colors.onSurfaceVariant} />
        <Text variant="titleSmall" style={{ flex: 1 }}>{t('library.importNotes')}</Text>
        {issues.length ? <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>{t(issues.length === 1 ? 'library.issueCountOne' : 'library.issueCount', { count: issues.length })}</Text> : null}
        <Icon source={expanded ? 'chevron-up' : 'chevron-down'} size={22} color={theme.colors.onSurfaceVariant} />
      </Pressable>
      <FlowDisclosure open={expanded}>
        <View aria-hidden={!expanded} style={{ gap: 8, paddingTop: 8, paddingBottom: 4 }}>
          {issues.slice(0, 10).map((issue, index) => <Text variant="bodyMedium" key={index}>{issue}</Text>)}
          {issues.length > 10 ? <Text variant="bodyMedium">{t('library.moreIssues', { count: issues.length - 10 })}</Text> : null}
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{t('library.completeness')}</Text>
        </View>
      </FlowDisclosure>
    </SheetCard>
  </StaggerItem>;
}

export function TranslationFields({ value, disabled = false, startIndex = 1, onChange }: { value: TranslationMetadata; disabled?: boolean; startIndex?: number; onChange: (field: Field, text: string) => void }) {
  const theme = useTheme();
  const inputs = React.useRef<Partial<Record<Field, React.ElementRef<typeof TextInput>>>>({});
  const { t } = useAppLanguage();
  const input = (field: Field, inRow = false) => {
    const index = fields.indexOf(field);
    const required = requiredFields.has(field);
    const error = fieldError(field, value[field]);
    const label = t(`library.field.${field}`);
    return <StaggerItem index={startIndex + index} style={inRow ? { flex: 1, minWidth: 0 } : undefined}>
      <TextInput
        ref={(node: React.ElementRef<typeof TextInput> | null) => { inputs.current[field] = node ?? undefined; }}
        mode="outlined" label={required ? `${label} *` : label} placeholder={label}
        accessibilityLabel={label} aria-required={required || undefined} aria-invalid={!!error}
        value={value[field] ?? ''} disabled={disabled} error={!!error} theme={{ roundness: 18 }} style={{ backgroundColor: theme.colors.surface }}
        autoCapitalize={field === 'language' ? 'none' : 'sentences'} autoCorrect={false}
        returnKeyType={field === 'license' ? 'done' : 'next'} blurOnSubmit={field === 'license'}
        onSubmitEditing={() => inputs.current[fields[index + 1]]?.focus()} onChangeText={text => onChange(field, text)}
      />
      {error ? <Text variant="bodySmall" style={{ color: theme.colors.error, marginTop: 4 }}>{t(error)}</Text> : null}
    </StaggerItem>;
  };
  return <View style={{ gap: 14 }}>
    {input('name')}
    <View style={{ flexDirection: 'row', gap: 8 }}>{input('abbreviation', true)}{input('language', true)}</View>
    <View style={{ flexDirection: 'row', gap: 8 }}>{input('canon', true)}{input('versification', true)}</View>
    {input('license')}
  </View>;
}
