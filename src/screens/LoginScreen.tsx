import React, { useCallback, useRef, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import {
  Eye,
  EyeOff,
  Lock,
  Moon,
  Sun,
  User,
} from "lucide-react-native";
import { ApiError } from "@/api/client";
import { AtmosphericBackground } from "@/components/atmospheric-background";
import { GlassCard } from "@/components/glass-card";
import { SlideToSignIn } from "@/components/slide-to-sign-in";
import { OfflineBanner } from "@/components/state-views";
import { useKeyboardScroll } from "@/hooks/use-keyboard-scroll";
import { useResponsiveLayout } from "@/hooks/use-responsive";
import { useAuth } from "@/providers/auth-provider";
import { useAppTheme } from "@/providers/theme-provider";
import { FontFamily, Radius, Spacing } from "@/theme/tokens";
import { haptics } from "@/utils/haptics";
import { loginFormSchema } from "@/validators/schemas";

export function LoginScreen() {
  const { signIn } = useAuth();
  const { palette, isDark, toggleTheme } = useAppTheme();
  const { isTablet } = useResponsiveLayout();
  const toggleRotation = useSharedValue(0);
  const { scrollRef, keyboardHeight, isKeyboardOpen, handleScroll, focusField } =
    useKeyboardScroll(132);
  const userFieldRef = useRef<View | null>(null);
  const passFieldRef = useRef<View | null>(null);

  const themeBtnAnimStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${toggleRotation.get()}deg` }],
  }));

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sliderResetKey, setSliderResetKey] = useState(0);

  const handleLogin = useCallback(async () => {
    if (isSubmitting) return;
    setServerError(null);

    const parsed = loginFormSchema.safeParse({ username, password });
    if (!parsed.success) {
      const nextErrors: { username?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        if (issue.path[0] === "username") nextErrors.username = issue.message;
        if (issue.path[0] === "password") nextErrors.password = issue.message;
      }
      setFieldErrors(nextErrors);
      setSliderResetKey((k) => k + 1);
      haptics.error();
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    try {
      await signIn(parsed.data.username, parsed.data.password);
      haptics.success();
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Unable to sign in. Check your network and try again.";
      setServerError(msg);
      setSliderResetKey((k) => k + 1);
      haptics.error();
    } finally {
      setIsSubmitting(false);
    }
  }, [isSubmitting, password, signIn, username]);

  return (
    <AtmosphericBackground>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex}
        >
          <View style={[styles.topBar, isTablet && styles.tabletBar]}>
            <View
              style={[
                styles.liveTag,
                {
                  backgroundColor: palette.glassBg,
                  borderColor: palette.glassBorder,
                },
              ]}
            >
              <View style={[styles.pingDot, { backgroundColor: palette.primary }]} />
              <Text style={[styles.liveTagText, { color: palette.onSurfaceVariant }]}>
                LIVE LEDGER
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Toggle theme"
              onPress={() => {
                haptics.selection();
                toggleRotation.set(
                  withSpring(toggleRotation.get() + 180, { duration: 360, dampingRatio: 0.85 })
                );
                toggleTheme();
              }}
              style={({ pressed }) => [
                styles.themeBtn,
                {
                  backgroundColor: palette.glassBgElevated,
                  borderColor: palette.glassBorder,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Animated.View style={themeBtnAnimStyle}>
                {isDark ? (
                  <Sun size={18} color={palette.secondary} />
                ) : (
                  <Moon size={18} color={palette.onSurface} />
                )}
              </Animated.View>
            </Pressable>
          </View>

          <ScrollView
            ref={scrollRef}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            contentContainerStyle={[
              styles.scroll,
              isTablet && styles.tabletScroll,
              isKeyboardOpen && {
                justifyContent: "flex-start",
                paddingBottom: keyboardHeight + Spacing.xxxl,
              },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            showsVerticalScrollIndicator={false}
          >
            <View style={[styles.centerCol, isTablet && styles.tabletCol]}>
              <OfflineBanner />

              <View style={styles.brandBlock}>
                <View
                  style={[
                    styles.logoOuterRing,
                    {
                      borderColor: isDark
                        ? "rgba(143, 160, 255, 0.28)"
                        : "rgba(11, 15, 29, 0.12)",
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.logoBox,
                      {
                        borderColor: palette.primaryContainer,
                        backgroundColor: palette.iconSurfaceBg,
                        boxShadow: `0 12px 32px ${palette.primaryGlow}`,
                      },
                    ]}
                  >
                    <Image
                      source={require("../../assets/icon.png")}
                      style={styles.logoImg}
                      resizeMode="cover"
                    />
                  </View>
                </View>
                <Text style={[styles.brandName, { color: palette.onSurface }]}>
                  SLOT TRACKER
                </Text>
                <Text style={[styles.brandTag, { color: palette.primary }]}>
                  FIX & NON-FIX PORTFOLIO
                </Text>
              </View>

              <GlassCard
                elevated
                waveAccent
                accentColor={palette.primaryContainer}
                style={styles.card}
              >
                <View style={styles.cardHeader}>
                  <Text style={[styles.title, { color: palette.onSurface }]}>
                    Welcome Back
                  </Text>
                  <Text style={[styles.subtitle, { color: palette.onSurfaceVariant }]}>
                    Sign in to access your investment ledger
                  </Text>
                </View>

                {serverError && (
                  <View
                    style={[
                      styles.errorBanner,
                      {
                        backgroundColor: palette.errorContainer,
                        borderColor: palette.error,
                      },
                    ]}
                  >
                    <Text style={[styles.errorBannerText, { color: palette.onErrorContainer }]}>
                      {serverError}
                    </Text>
                  </View>
                )}

                <View ref={userFieldRef} style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: palette.onSurfaceVariant }]}>
                    USERNAME
                  </Text>
                  <View
                    style={[
                      styles.inputWrap,
                      {
                        backgroundColor: isDark ? palette.inputBg : palette.surfaceContainerLow,
                        borderColor: fieldErrors.username ? palette.error : palette.inputBorder,
                      },
                    ]}
                  >
                    <User size={18} color={palette.outline} />
                    <TextInput
                      testID="login-username"
                      value={username}
                      onFocus={() => focusField(userFieldRef)}
                      onChangeText={(t) => {
                        setUsername(t);
                        if (fieldErrors.username) {
                          setFieldErrors((p) => ({ ...p, username: undefined }));
                        }
                      }}
                      placeholder="Enter your username"
                      placeholderTextColor={palette.outline}
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="next"
                      style={[styles.input, { color: palette.onSurface }]}
                    />
                  </View>
                  {fieldErrors.username && (
                    <Text style={[styles.fieldError, { color: palette.error }]}>
                      {fieldErrors.username}
                    </Text>
                  )}
                </View>

                <View ref={passFieldRef} style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: palette.onSurfaceVariant }]}>
                    PASSWORD
                  </Text>
                  <View
                    style={[
                      styles.inputWrap,
                      {
                        backgroundColor: isDark ? palette.inputBg : palette.surfaceContainerLow,
                        borderColor: fieldErrors.password ? palette.error : palette.inputBorder,
                      },
                    ]}
                  >
                    <Lock size={18} color={palette.outline} />
                    <TextInput
                      testID="login-password"
                      value={password}
                      onFocus={() => focusField(passFieldRef)}
                      onChangeText={(t) => {
                        setPassword(t);
                        if (fieldErrors.password) {
                          setFieldErrors((p) => ({ ...p, password: undefined }));
                        }
                      }}
                      placeholder="••••••••"
                      placeholderTextColor={palette.outline}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      returnKeyType="done"
                      onSubmitEditing={handleLogin}
                      style={[styles.input, { color: palette.onSurface }]}
                    />
                    <Pressable
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                      onPress={() => setShowPassword((v) => !v)}
                    >
                      {showPassword ? (
                        <EyeOff size={18} color={palette.outline} />
                      ) : (
                        <Eye size={18} color={palette.outline} />
                      )}
                    </Pressable>
                  </View>
                  {fieldErrors.password && (
                    <Text style={[styles.fieldError, { color: palette.error }]}>
                      {fieldErrors.password}
                    </Text>
                  )}
                </View>

                <SlideToSignIn
                  testID="login-submit"
                  isSubmitting={isSubmitting}
                  resetKey={sliderResetKey}
                  onComplete={() => {
                    void handleLogin();
                  }}
                />
              </GlassCard>

              <Text style={[styles.footerSecurity, { color: palette.onSurfaceVariant }]}>
                Encrypted API session · Biometric lock ready
              </Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </AtmosphericBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
  },
  tabletBar: {
    maxWidth: 880,
    width: "100%",
    alignSelf: "center",
  },
  liveTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: 7,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  liveTagText: {
    fontFamily: FontFamily.dmBold,
    fontSize: 10,
    letterSpacing: 1.2,
  },
  pingDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  themeBtn: {
    width: 42,
    height: 42,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
  },
  tabletScroll: {
    alignItems: "center",
  },
  centerCol: {
    width: "100%",
  },
  tabletCol: {
    maxWidth: 480,
  },
  brandBlock: {
    alignItems: "center",
    marginBottom: Spacing.xxl,
    gap: Spacing.xs,
  },
  logoOuterRing: {
    padding: 6,
    borderRadius: Radius.xxl + 4,
    borderWidth: 1,
    marginBottom: Spacing.xs,
  },
  logoBox: {
    width: 76,
    height: 76,
    borderRadius: Radius.xl,
    borderWidth: 2,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  logoImg: {
    width: "100%",
    height: "100%",
  },
  brandName: {
    fontFamily: FontFamily.soraExtraBold,
    fontSize: 22,
    letterSpacing: 1.2,
    marginTop: 4,
  },
  brandTag: {
    fontFamily: FontFamily.dmBold,
    fontSize: 10,
    letterSpacing: 2.2,
  },
  card: {
    borderRadius: Radius.xxl,
    padding: Spacing.xxl,
    gap: Spacing.lg,
  },
  cardHeader: {
    gap: 4,
  },
  title: {
    fontFamily: FontFamily.soraBold,
    fontSize: 25,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: FontFamily.dmRegular,
    fontSize: 13.5,
  },
  errorBanner: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  errorBannerText: {
    fontFamily: FontFamily.dmMedium,
    fontSize: 13,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontFamily: FontFamily.dmBold,
    fontSize: 10.5,
    letterSpacing: 1.1,
    marginLeft: 2,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    height: 54,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: Spacing.md,
  },
  input: {
    flex: 1,
    fontFamily: FontFamily.dmRegular,
    fontSize: 15,
    paddingVertical: 0,
  },
  fieldError: {
    fontFamily: FontFamily.dmMedium,
    fontSize: 12,
    marginLeft: 2,
  },
  footerSecurity: {
    fontFamily: FontFamily.dmMedium,
    fontSize: 11,
    textAlign: "center",
    marginTop: Spacing.xl,
  },
});
