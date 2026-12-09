import React from "react";
import { useTheme } from "react-native-paper";
import { ActionRow } from "@/components/ActionRow";
import { DesignText as Text } from "@/components/DesignText";
import { EmptyState } from "@/components/EmptyStates";
import { SheetCard } from "@/components/SheetCard";
import { appIdentity } from "@/src/config/app";
import appConfig from "../../app.json";
import { InformationAnimation } from "./InformationAnimation";
import { SettingsModal } from "./SettingsModal";

export const information = {
  app: { iconColor: "#72A6CE", label: "About App", icon: "cellphone-information", description: `More details about ${appIdentity.name}` },
  developer: { iconColor: "#B391D4", label: "About Developer", icon: "account-hard-hat-outline", description: "More details about the developer" },
  privacy: { iconColor: "#42B994", label: "Privacy Policy", icon: "shield-check-outline", description: "How your data is handled" },
  licenses: { iconColor: "#D5A05F", label: "Open Source Licenses", icon: "file-document-outline", description: "Third-party acknowledgements" },
  support: { iconColor: "#D980AB", label: "Support Development", icon: "heart-outline", description: "Help fund future updates" },
  issue: { iconColor: "#E66B75", label: "Report an Issue", icon: "message-alert-outline", description: `Help improve ${appIdentity.name}` },
  feature: { iconColor: "#D8AD52", label: "Suggest a Feature", icon: "lightbulb-outline", description: "Share an idea for a future update" },
} as const;

export type InformationDestination = keyof typeof information;
export const supportDestinations = ["support", "issue", "feature"] as const;
const aboutSections = [
  { label: "Info", destinations: ["app", "developer"] },
  { label: "Legal", destinations: ["privacy", "licenses"] },
] as const;
const groupedCard = { marginHorizontal: 0, marginBottom: 0 };

export function AboutModal({ visible, onDismiss, dismissable, onOpen }: {
  visible: boolean;
  onDismiss: () => void;
  dismissable: boolean;
  onOpen: (destination: InformationDestination) => void;
}) {
  const theme = useTheme();
  return (
    <SettingsModal visible={visible} title="About" onDismiss={onDismiss} dismissable={dismissable}>
      {visible ? <InformationAnimation name="about" /> : null}
      {aboutSections.map(section => (
        <SheetCard key={section.label} sectionLabel={section.label} theme={theme} style={groupedCard}>
          {section.destinations.map(destination => {
            const { label, description, icon, iconColor } = information[destination];
            return <ActionRow key={destination} label={label} description={description} icon={icon} iconColor={iconColor} theme={theme} onPress={() => onOpen(destination)} />;
          })}
        </SheetCard>
      ))}
      <SheetCard sectionLabel="Version" theme={theme} style={groupedCard}>
        <ActionRow icon="information-outline" iconColor="#8096C8" label="Version" description="Installed app build" theme={theme} showChevron={false}
          rightElement={<Text style={{ color: theme.colors.onSurfaceVariant }}>{appConfig.expo.version}</Text>} />
      </SheetCard>
    </SettingsModal>
  );
}

export function InformationModal({ destination, onDismiss }: { destination: InformationDestination | null; onDismiss: () => void }) {
  const item = destination ? information[destination] : null;
  return (
    <SettingsModal visible={item !== null} title={item?.label ?? ""} onDismiss={onDismiss} zIndex={1200}>
      {destination ? <InformationAnimation name={destination} /> : null}
      {destination === "app" ? <Text>An offline-first Bible reader. Import your own scripture, choose a translation and read without an account or connection. Keep your place, revisit recent chapters and organise saved verses, highlights and notes.</Text>
        : destination === "privacy" ? <Text>Imported Bibles, preferences and reading history stay on this device. The app has no accounts, cloud synchronization, analytics or telemetry. Uninstalling the app or clearing its data removes local content. Device-level backups are controlled by your operating system.</Text>
        : destination === "developer" ? <Text>Stephen Paul</Text>
        : destination === "licenses" ? <Text>Application: GPL-3.0-only. Figtree, Bebas Neue and Lora: SIL Open Font License 1.1. The optional World English Bible is public domain; its name is a trademark of eBible.org. See https://worldenglish.bible/ and the repository THIRD_PARTY_NOTICES.md for details. Imported translation licensing is shown in Manage Bibles.</Text>
        : item ? <EmptyState icon={item.icon} title="Nothing here yet" subtitle="Content will appear here." /> : null}
    </SettingsModal>
  );
}
