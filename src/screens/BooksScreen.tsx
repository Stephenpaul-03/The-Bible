import React from "react";
import { View, ScrollView, Pressable } from "react-native";
import { Text, useTheme } from "react-native-paper";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { AnimatedPaperModal } from "@/components/modal/modal";
import type { RootParamList } from "@/navigation/types";
import { books } from "@/src/bible/books";

export function BooksScreen() {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootParamList>>();
  const [selected, setSelected] = React.useState<number | null>(null);
  const pending = React.useRef<RootParamList["Reader"] | null>(null);
  const book = selected === null ? undefined : books[selected];
  return <View style={{ flex: 1 }}>
    <ScrollView contentContainerStyle={{ padding: 20, gap: 12, width: "100%", maxWidth: 760, alignSelf: "center" }}>
      <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>King James Version · Preview</Text>
      {["Old Testament", "New Testament"].map(group => <View key={group} style={{ gap: 4 }}>
        <Text variant="titleMedium" accessibilityRole="header" style={{ marginVertical: 12, color: theme.colors.primary }}>{group}</Text>
        {books.filter(item => item.testament === group).map(item => <Pressable key={item.index} accessibilityRole="button" onPress={() => setSelected(item.index)} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 14, borderBottomWidth: 1, borderColor: theme.colors.outlineVariant }}>
          <Text variant="bodyLarge" style={{ flex: 1 }}>{item.name}</Text>
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>{item.chapters} chapters</Text>
        </Pressable>)}
      </View>)}
    </ScrollView>
    <AnimatedPaperModal visible={book !== undefined} onDismiss={() => setSelected(null)} onHidden={() => { const next = pending.current; pending.current = null; if (next) navigation.navigate("Reader", next); }} contentContainerStyle={{ backgroundColor: theme.colors.surface, borderRadius: 24, padding: 20, maxHeight: "80%" }}>
      {book && <View style={{ gap: 16, flexShrink: 1 }}>
        <Text variant="headlineSmall">{book.name}</Text>
        <Text variant="bodySmall">Select a chapter</Text>
        <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {Array.from({ length: book.chapters }, (_, i) => <Pressable key={i} accessibilityRole="button" accessibilityLabel={`Chapter ${i + 1}`} onPress={() => { pending.current = { bookIndex: book.index, chapter: i + 1 }; setSelected(null); }} style={{ width: 48, height: 48, borderRadius: 12, borderWidth: 1, borderColor: theme.colors.outlineVariant, alignItems: "center", justifyContent: "center" }}><Text>{i + 1}</Text></Pressable>)}
        </ScrollView>
      </View>}
    </AnimatedPaperModal>
  </View>;
}
