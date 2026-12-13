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
import { useAppLanguage } from "@/src/i18n/AppLanguageProvider";
import type { Translate } from "@/src/i18n/messages";

const information = {
  app: { iconColor: "#72A6CE", label: "settings.aboutApp", icon: "cellphone-information", description: "settings.aboutAppDescription" },
  developer: { iconColor: "#B391D4", label: "settings.aboutDeveloper", icon: "account-hard-hat-outline", description: "settings.aboutDeveloperDescription" },
  privacy: { iconColor: "#42B994", label: "settings.privacy", icon: "shield-check-outline", description: "settings.privacyDescription" },
  licenses: { iconColor: "#D5A05F", label: "settings.licenses", icon: "file-document-outline", description: "settings.licensesDescription" },
  support: { iconColor: "#D980AB", label: "settings.supportDevelopment", icon: "heart-outline", description: "settings.supportDevelopmentDescription" },
  issue: { iconColor: "#E66B75", label: "settings.reportIssue", icon: "message-alert-outline", description: "settings.reportIssueDescription" },
  feature: { iconColor: "#D8AD52", label: "settings.suggestFeature", icon: "lightbulb-outline", description: "settings.suggestFeatureDescription" },
} as const;

export type InformationDestination = keyof typeof information;
export const supportDestinations = ["support", "issue", "feature"] as const;
export function informationRow(destination: InformationDestination, t: Translate) {
  const item = information[destination];
  return { ...item, label: t(item.label), description: t(item.description, { appName: appIdentity.name }) };
}
const aboutSections = [
  { label: "settings.aboutInfo", destinations: ["app", "developer"] },
  { label: "settings.aboutLegal", destinations: ["privacy", "licenses"] },
] as const;
const groupedCard = { marginHorizontal: 0, marginBottom: 0 };

export function AboutModal({ visible, onDismiss, dismissable, onOpen }: {
  visible: boolean;
  onDismiss: () => void;
  dismissable: boolean;
  onOpen: (destination: InformationDestination) => void;
}) {
  const theme = useTheme();
  const { t, language } = useAppLanguage();
  return (
    <SettingsModal visible={visible} title={t('settings.about')} onDismiss={onDismiss} dismissable={dismissable}>
      {aboutSections.map(section => (
        <SheetCard key={section.label} sectionLabel={t(section.label)} theme={theme} style={groupedCard}>
          {section.destinations.map(destination => {
            const { label, description, icon, iconColor } = informationRow(destination, t);
            return <ActionRow key={destination} compactText={language === 'ta'} label={label} description={description} icon={icon} iconColor={iconColor} theme={theme} onPress={() => onOpen(destination)} />;
          })}
        </SheetCard>
      ))}
      <SheetCard sectionLabel={t('settings.aboutVersion')} theme={theme} style={groupedCard}>
        <ActionRow compactText={language === 'ta'} icon="information-outline" iconColor="#8096C8" label={t('settings.aboutVersion')} description={t('settings.aboutBuild')} theme={theme} showChevron={false}
          rightElement={<Text style={{ color: theme.colors.onSurfaceVariant }}>{appConfig.expo.version}</Text>} />
      </SheetCard>
    </SettingsModal>
  );
}

export function InformationModal({ destination, onDismiss }: { destination: InformationDestination | null; onDismiss: () => void }) {
  const { t } = useAppLanguage();
  const item = destination ? informationRow(destination, t) : null;
  return (
    <SettingsModal visible={item !== null} title={item?.label ?? ""} onDismiss={onDismiss} zIndex={1200}>
      {destination ? <InformationAnimation name={destination} /> : null}
      {destination === "app" ? <Text>{t('settings.appBody')}</Text>
        : destination === "privacy" ? <Text>{t('settings.privacyBody')}</Text>
        : destination === "developer" ? <Text>Stephen Paul</Text>
        : destination === "licenses" ? <Text>{t('settings.licensesBody')}</Text>
        : item ? <EmptyState icon={item.icon} title={t('settings.emptyTitle')} subtitle={t('settings.emptyHint')} /> : null}
    </SettingsModal>
  );
}
