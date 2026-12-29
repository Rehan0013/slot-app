import ReactNativeHapticFeedback from "react-native-haptic-feedback";

const OPTIONS = {
  enableVibrateFallback: true,
  ignoreAndroidSystemSettings: false,
};

export const haptics = {
  selection() {
    try {
      ReactNativeHapticFeedback.trigger("selection", OPTIONS);
    } catch {}
  },
  impactLight() {
    try {
      ReactNativeHapticFeedback.trigger("impactLight", OPTIONS);
    } catch {}
  },
  impactMedium() {
    try {
      ReactNativeHapticFeedback.trigger("impactMedium", OPTIONS);
    } catch {}
  },
  success() {
    try {
      ReactNativeHapticFeedback.trigger("notificationSuccess", OPTIONS);
    } catch {}
  },
  warning() {
    try {
      ReactNativeHapticFeedback.trigger("notificationWarning", OPTIONS);
    } catch {}
  },
  error() {
    try {
      ReactNativeHapticFeedback.trigger("notificationError", OPTIONS);
    } catch {}
  },
};
