import React, { useMemo } from "react";
import { StatusBar, StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from "@react-navigation/native";
import { AppNavigator } from "@/navigation/AppNavigator";
import { AuthProvider } from "@/providers/auth-provider";
import { BatteryAndMotionProvider } from "@/providers/battery-motion-provider";
import { AppQueryProvider } from "@/providers/query-provider";
import { SecurityProvider } from "@/providers/security-provider";
import { AppThemeProvider, useAppTheme } from "@/providers/theme-provider";

function RootContent() {
  const { isDark, palette, rootTransitionOpacity } = useAppTheme();

  const navTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      dark: isDark,
      colors: {
        ...base.colors,
        primary: palette.primary,
        background: palette.background,
        card: palette.surfaceContainer,
        text: palette.onSurface,
        border: palette.glassBorder,
        notification: palette.error,
      },
    };
  }, [isDark, palette]);

  const fadeStyle = useAnimatedStyle(() => ({
    opacity: rootTransitionOpacity.get(),
  }));

  return (
    <Animated.View
      style={[
        styles.root,
        { backgroundColor: palette.background },
        fadeStyle,
      ]}
    >
      <NavigationContainer theme={navTheme}>
        <StatusBar
          barStyle={isDark ? "light-content" : "dark-content"}
          backgroundColor={palette.background}
          translucent={false}
        />
        <AppNavigator />
      </NavigationContainer>
    </Animated.View>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <AppThemeProvider>
          <BatteryAndMotionProvider>
            <AppQueryProvider>
              <AuthProvider>
                <SecurityProvider>
                  <RootContent />
                </SecurityProvider>
              </AuthProvider>
            </AppQueryProvider>
          </BatteryAndMotionProvider>
        </AppThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
