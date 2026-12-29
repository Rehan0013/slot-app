import React, { useState } from "react";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import {
  BatteryCharging,
  ChevronRight,
  FileText,
  Fingerprint,
  LogOut,
  Monitor,
  Moon,
  Settings,
  Sun,
  Users,
} from "lucide-react-native";
import { AnimatedSegmentedControl } from "@/components/animated-segmented-control";
import { AtmosphericBackground } from "@/components/atmospheric-background";
import { GlassCard } from "@/components/glass-card";
import { LogoutPopup } from "@/components/logout-popup";
import { PressableScale } from "@/components/pressable-scale";
import { useResponsiveLayout } from "@/hooks/use-responsive";
import type { RootStackParamList } from "@/navigation/types";
import { useAuth } from "@/providers/auth-provider";
import { useBatteryAndMotion } from "@/providers/battery-motion-provider";
import { useSecurity } from "@/providers/security-provider";
import { type ThemeMode, useAppTheme } from "@/providers/theme-provider";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";
import { haptics } from "@/utils/haptics";

export function SettingsScreen() {
  const { user } = useAuth();
  const { palette, themeMode, setThemeMode } = useAppTheme();
  const { biometricAvailable, biometricEnabled, setBiometricEnabled } = useSecurity();
  const { batteryLevel, isPowerSaver } = useBatteryAndMotion();
  const { isTablet, formMaxWidth } = useResponsiveLayout();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [showLogoutPopup, setShowLogoutPopup] = useState(false);

  const displayName = user?.name || user?.username || "User";
  const initial = displayName[0]?.toUpperCase() ?? "U";

  const handleLogout = () => {
    setShowLogoutPopup(true);
  };

  const themeOptions: {
    key: ThemeMode;
    label: string;
    Icon: React.ComponentType<{ size?: number; color?: string }>;
  }[] = [
    { key: "system", label: "System", Icon: Monitor },
    { key: "light", label: "Light", Icon: Sun },
    { key: "dark", label: "Dark", Icon: Moon },
  ];

  return (
    <AtmosphericBackground>
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={[styles.centeredShell, { maxWidth: formMaxWidth }]}>
          <View style={styles.header}>
            <View
              style={[
                styles.headerIcon,
                {
                  backgroundColor: palette.iconSurfaceBg,
                  borderColor: palette.iconSurfaceBorder,
                },
              ]}
            >
              <Settings size={18} color={palette.primary} />
            </View>
            <View>
              <Text style={[styles.headerTitle, { color: palette.onSurface }]}>
                App Settings
              </Text>
              <Text style={[styles.headerSub, { color: palette.onSurfaceVariant }]}>
                Theme, security & administration
              </Text>
            </View>
          </View>

          <ScrollView
            contentContainerStyle={[
              styles.scroll,
              { paddingBottom: insets.bottom + 110 },
            ]}
            showsVerticalScrollIndicator={false}
          >
            <GlassCard elevated waveAccent style={styles.card}>
              <View style={[styles.profileRow, { borderBottomColor: palette.glassBorder }]}>
                <View
                  style={[
                    styles.avatar,
                    {
                      backgroundColor: palette.iconSurfaceBg,
                      borderColor: palette.iconSurfaceBorder,
                    },
                  ]}
                >
                  <Text style={[styles.avatarText, { color: palette.primary }]}>
                    {initial}
                  </Text>
                </View>
                <View>
                  <Text style={[styles.userName, { color: palette.onSurface }]}>
                    {displayName.toUpperCase()}
                  </Text>
                  <Text style={[styles.userRole, { color: palette.onSurfaceVariant }]}>
                    System Administrator
                  </Text>
                </View>
              </View>

              <View style={styles.settingBlock}>
                <Text style={[styles.settingTitle, { color: palette.onSurfaceVariant }]}>
                  APPEARANCE
                </Text>
                <AnimatedSegmentedControl
                  value={themeMode}
                  onChange={setThemeMode}
                  pillRadius={Radius.full}
                  options={themeOptions.map(({ key, label, Icon }) => ({
                    key,
                    label,
                    renderIcon: (_selected, color) => <Icon size={14} color={color} />,
                  }))}
                />
              </View>

              <View style={styles.toggleRow}>
                <View style={styles.toggleLeft}>
                  <Fingerprint size={20} color={palette.primary} />
                  <View style={styles.flex}>
                    <Text style={[styles.rowTitle, { color: palette.onSurface }]}>
                      Biometric App Lock
                    </Text>
                    <Text style={[styles.rowSub, { color: palette.onSurfaceVariant }]}>
                      {biometricAvailable
                        ? "Auto-lock after inactivity or backgrounding"
                        : "No enrolled biometrics detected on this device"}
                    </Text>
                  </View>
                </View>
                <Switch
                  value={biometricEnabled}
                  disabled={!biometricAvailable}
                  onValueChange={(val) => {
                    haptics.selection();
                    void setBiometricEnabled(val);
                  }}
                  trackColor={{
                    false: palette.surfaceContainerHighest,
                    true: palette.primaryContainer,
                  }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={[styles.batteryRow, { backgroundColor: palette.inputBg }]}>
                <BatteryCharging size={16} color={palette.secondary} />
                <Text style={[styles.batteryText, { color: palette.onSurfaceVariant }]}>
                  Battery: {batteryLevel >= 0 ? `${Math.round(batteryLevel * 100)}%` : "N/A"} ·{" "}
                  {isPowerSaver ? "Power Saver active (reduced motion)" : "Normal performance"}
                </Text>
              </View>

              <PressableScale
                haptic
                onPress={handleLogout}
                style={[
                  styles.logoutBtn,
                  { backgroundColor: palette.errorContainer, borderColor: palette.error },
                ]}
              >
                <LogOut size={16} color={palette.error} />
                <Text style={[styles.logoutText, { color: palette.error }]}>
                  Log Out Session
                </Text>
              </PressableScale>
            </GlassCard>

            <View style={isTablet ? styles.tabletNavRow : styles.navStack}>
              <PressableScale
                haptic
                onPress={() => navigation.navigate("ManageSlots")}
                style={isTablet ? styles.tabletNavCol : undefined}
              >
                <GlassCard elevated style={styles.navCard}>
                  <View style={styles.navLeft}>
                    <View
                      style={[
                        styles.navIcon,
                        {
                          backgroundColor: palette.iconSurfaceBg,
                          borderColor: palette.iconSurfaceBorder,
                        },
                      ]}
                    >
                      <Users size={19} color={palette.primary} />
                    </View>
                    <View>
                      <Text style={[styles.navTitle, { color: palette.onSurface }]}>
                        Manage Slots
                      </Text>
                      <Text style={[styles.navSub, { color: palette.onSurfaceVariant }]}>
                        Search, Edit, or Delete Slots
                      </Text>
                    </View>
                  </View>
                  <ChevronRight size={20} color={palette.onSurfaceVariant} />
                </GlassCard>
              </PressableScale>

              <PressableScale
                haptic
                onPress={() => navigation.navigate("Terms")}
                style={isTablet ? styles.tabletNavCol : undefined}
              >
                <GlassCard elevated style={styles.navCard}>
                  <View style={styles.navLeft}>
                    <View
                      style={[
                        styles.navIcon,
                        {
                          backgroundColor: palette.secondaryGlow,
                          borderColor: palette.secondary,
                        },
                      ]}
                    >
                      <FileText size={19} color={palette.secondary} />
                    </View>
                    <View>
                      <Text style={[styles.navTitle, { color: palette.onSurface }]}>
                        Terms & Conditions
                      </Text>
                      <Text style={[styles.navSub, { color: palette.onSurfaceVariant }]}>
                        Prospectus · Fix & Non-Fix
                      </Text>
                    </View>
                  </View>
                  <ChevronRight size={20} color={palette.onSurfaceVariant} />
                </GlassCard>
              </PressableScale>
            </View>
          </ScrollView>
        </View>

        <LogoutPopup
          visible={showLogoutPopup}
          onClose={() => setShowLogoutPopup(false)}
        />
      </SafeAreaView>
    </AtmosphericBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  centeredShell: {
    flex: 1,
    width: "100%",
    alignSelf: "center",
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontFamily: FontFamily.soraBold, fontSize: 17 },
  headerSub: { fontFamily: FontFamily.dmMedium, fontSize: 11 },
  scroll: { padding: Spacing.lg, gap: Spacing.lg },
  card: { gap: Spacing.lg },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingBottom: Spacing.lg,
    borderBottomWidth: 1,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontFamily: FontFamily.soraBold, fontSize: 20 },
  userName: { fontFamily: FontFamily.soraSemiBold, fontSize: 15 },
  userRole: { fontFamily: FontFamily.dmMedium, fontSize: 11, marginTop: 2 },
  settingBlock: { gap: Spacing.sm },
  settingTitle: { fontFamily: FontFamily.dmBold, fontSize: 10, letterSpacing: 0.9 },
  themePills: {
    flexDirection: "row",
    padding: 4,
    borderRadius: Radius.full,
    gap: 4,
  },
  themePill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radius.full,
  },
  themePillText: { fontFamily: FontFamily.dmBold, fontSize: 11 },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  toggleLeft: { flexDirection: "row", alignItems: "center", gap: Spacing.md, flex: 1 },
  rowTitle: { fontFamily: FontFamily.soraSemiBold, fontSize: 13 },
  rowSub: { fontFamily: FontFamily.dmRegular, fontSize: 11, marginTop: 2 },
  batteryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
  batteryText: { fontFamily: FontFamily.dmMedium, fontSize: 11, flex: 1 },
  logoutBtn: {
    height: 48,
    borderRadius: Radius.full,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },
  logoutText: {
    fontFamily: FontFamily.dmBold,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.7,
  },
  navStack: {
    gap: Spacing.lg,
  },
  tabletNavRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  tabletNavCol: {
    flex: 1,
  },
  navCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  navLeft: { flexDirection: "row", alignItems: "center", gap: Spacing.md, flex: 1 },
  navIcon: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  navTitle: { fontFamily: FontFamily.soraSemiBold, fontSize: 14 },
  navSub: { fontFamily: FontFamily.dmRegular, fontSize: 11, marginTop: 2 },
});
