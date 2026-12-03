import React from "react";
import { View, ScrollView, Platform } from "react-native";
import { Text, IconButton, Button, SegmentedButtons, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AnimatedPaperModal } from "@/components/modal/modal";
import type { RootParamList } from "@/navigation/types";
import { books, adjacentChapter, previewVerses } from "@/src/bible/books";

export function ReaderScreen({ route, navigation }: NativeStackScreenProps<RootParamList, "Reader">) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { bookIndex, chapter } = route.params;
  const book = books[bookIndex];
  const [size, setSize] = React.useState(20);
  const [appearance, setAppearance] = React.useState("system");
  const [options, setOptions] = React.useState(false);
  const [serif, setSerif] = React.useState(true);
  const verses = previewVerses[`${book.name}:${chapter}`];
  const bg = appearance === "sepia" ? "#F3EBDD" : appearance === "dark" ? "#171717" : appearance === "light" ? "#FAFAF8" : theme.colors.background;
  const fg = appearance === "sepia" ? "#443A2C" : appearance === "dark" ? "#EAEAEA" : appearance === "light" ? "#222222" : theme.colors.onSurface;
  const previous = adjacentChapter(bookIndex, chapter, -1);
  const next = adjacentChapter(bookIndex, chapter, 1);
  const fontFamily = serif ? Platform.select({ android: "serif", ios: "Georgia", default: "Georgia, serif" }) : undefined;
  return <View style={{ flex: 1, backgroundColor: bg, paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }}>
    <View style={{ flexDirection: "row", alignItems: "center", padding: 8 }}>
      <IconButton icon="arrow-left" iconColor={fg} accessibilityLabel="Back to books" onPress={() => navigation.goBack()} />
      <View style={{ flex: 1 }}><Text variant="titleLarge" style={{ color: fg }}>{book.name} {chapter}</Text><Text style={{ color: fg, opacity: 0.7 }}>KJV · Preview</Text></View>
      <IconButton icon="format-font" iconColor={fg} accessibilityLabel="Reading appearance" onPress={() => setOptions(true)} />
    </View>
    <ScrollView key={`${bookIndex}:${chapter}`} contentContainerStyle={{ padding: 24, gap: 18, width: "100%", maxWidth: 720, alignSelf: "center" }}>
      <Text style={{ fontFamily, fontSize: 30, color: fg, textAlign: "center", marginVertical: 16 }}>{book.name} {chapter}</Text>
      {verses ? <><Text style={{ color: fg, opacity: 0.7 }}>Preview excerpt · not the complete chapter</Text>{verses.map((verse, i) => <Text key={i} selectable style={{ fontFamily, fontSize: size, lineHeight: size * 1.65, color: fg }}><Text style={{ fontSize: size * 0.65, color: fg, opacity: 0.65 }}>{i + 1}  </Text>{verse}</Text>)}</> : <Text style={{ color: fg, textAlign: "center" }}>Scripture is not installed for this chapter yet. Bible import is coming in the next development pass.</Text>}
    </ScrollView>
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12 }}>
      <IconButton icon="chevron-left" iconColor={fg} disabled={!previous} accessibilityLabel="Previous chapter" onPress={() => previous && navigation.setParams(previous)} />
      <Text style={{ color: fg }}>{chapter} / {book.chapters}</Text>
      <IconButton icon="chevron-right" iconColor={fg} disabled={!next} accessibilityLabel="Next chapter" onPress={() => next && navigation.setParams(next)} />
    </View>
    <AnimatedPaperModal visible={options} onDismiss={() => setOptions(false)} presentation="sheet" contentContainerStyle={{ backgroundColor: theme.colors.surface, padding: 20 }}>
      <View style={{ gap: 16 }}>
        <Text variant="titleLarge">Reading appearance</Text>
        <SegmentedButtons value={appearance} onValueChange={setAppearance} buttons={["system","light","sepia","dark"].map(value => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} />
        <SegmentedButtons value={serif ? "serif" : "sans"} onValueChange={value => setSerif(value === "serif")} buttons={[{ value: "serif", label: "Serif" }, { value: "sans", label: "Sans serif" }]} />
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}><Button disabled={size <= 14} onPress={() => setSize(n => n - 1)}>A−</Button><Text>{size}</Text><Button disabled={size >= 32} onPress={() => setSize(n => n + 1)}>A+</Button></View>
      </View>
    </AnimatedPaperModal>
  </View>;
}
