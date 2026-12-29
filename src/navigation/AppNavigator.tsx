import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import {
  createBottomTabNavigator,
  type BottomTabBarProps,
} from "@react-navigation/bottom-tabs";
import { BootSplashScreen } from "@/components/boot-splash-screen";
import { FloatingTabBar } from "@/components/floating-tab-bar";
import { useAuth } from "@/providers/auth-provider";
import { useBatteryAndMotion } from "@/providers/battery-motion-provider";
import { useAppTheme } from "@/providers/theme-provider";
import { ActivityScreen } from "@/screens/ActivityScreen";
import { AnalyticsScreen } from "@/screens/AnalyticsScreen";
import { DashboardScreen } from "@/screens/DashboardScreen";
import { EditSlotScreen } from "@/screens/EditSlotScreen";
import { LoginScreen } from "@/screens/LoginScreen";
import { ManageSlotsScreen } from "@/screens/ManageSlotsScreen";
import { NewSlotScreen } from "@/screens/NewSlotScreen";
import { SettingsScreen } from "@/screens/SettingsScreen";
import { SlotDetailsScreen } from "@/screens/SlotDetailsScreen";
import { TermsScreen } from "@/screens/TermsScreen";
import { WelcomeScreen } from "@/screens/WelcomeScreen";
import type { MainTabParamList, RootStackParamList } from "./types";

const RootStack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const renderCustomTabBar = (props: BottomTabBarProps) => (
  <FloatingTabBar {...props} />
);

function MainTabs() {
  const { shouldReduceMotion } = useBatteryAndMotion();

  return (
    <Tab.Navigator
      detachInactiveScreens
      tabBar={renderCustomTabBar}
      screenOptions={{
        headerShown: false,
        lazy: true,
        animation: shouldReduceMotion ? "none" : "fade",
      }}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Activity" component={ActivityScreen} />
      <Tab.Screen name="Analytics" component={AnalyticsScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const { isAuthenticated, isHydrated } = useAuth();
  const { isThemeHydrated, palette } = useAppTheme();
  const { shouldReduceMotion } = useBatteryAndMotion();
  const [bootDone, setBootDone] = useState(false);

  const hydrated = isHydrated && isThemeHydrated;

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      {hydrated && (
        <RootStack.Navigator
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: palette.background },
            animation: shouldReduceMotion ? "fade" : "slide_from_right",
            animationDuration: shouldReduceMotion ? 160 : 250,
          }}
        >
          {!isAuthenticated ? (
            <RootStack.Screen
              name="Login"
              component={LoginScreen}
              options={{ animation: "fade" }}
            />
          ) : (
            <>
              <RootStack.Screen
                name="Welcome"
                component={WelcomeScreen}
                options={{ animation: "fade" }}
              />
              <RootStack.Screen
                name="MainTabs"
                component={MainTabs}
                options={{ animation: "fade" }}
              />
              <RootStack.Screen
                name="SlotDetails"
                component={SlotDetailsScreen}
                options={{
                  animation: shouldReduceMotion ? "fade" : "slide_from_right",
                }}
              />
              <RootStack.Screen
                name="NewSlot"
                component={NewSlotScreen}
                options={{
                  presentation: "modal",
                  animation: shouldReduceMotion ? "fade" : "slide_from_bottom",
                }}
              />
              <RootStack.Screen
                name="EditSlot"
                component={EditSlotScreen}
                options={{
                  presentation: "modal",
                  animation: shouldReduceMotion ? "fade" : "slide_from_bottom",
                }}
              />
              <RootStack.Screen
                name="ManageSlots"
                component={ManageSlotsScreen}
                options={{
                  animation: shouldReduceMotion ? "fade" : "slide_from_right",
                }}
              />
              <RootStack.Screen
                name="Terms"
                component={TermsScreen}
                options={{
                  animation: shouldReduceMotion ? "fade" : "slide_from_right",
                }}
              />
            </>
          )}
        </RootStack.Navigator>
      )}

      {!bootDone && (
        <BootSplashScreen ready={hydrated} onFinish={() => setBootDone(true)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
