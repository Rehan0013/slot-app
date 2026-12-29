import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  AppState,
  type AppStateStatus,
  DeviceEventEmitter,
  NativeEventEmitter,
  NativeModules,
  Platform,
} from "react-native";
import DeviceInfo, { type PowerState } from "react-native-device-info";
import NetInfo from "@react-native-community/netinfo";
import { useReducedMotion } from "react-native-reanimated";

interface BatteryAndMotionValue {
  batteryLevel: number;
  batteryState: string;
  lowPowerMode: boolean;
  isPowerSaver: boolean;
  systemReducedMotion: boolean;
  shouldReduceMotion: boolean;
  allowLoopingAnimations: boolean;
  useStaticBackgrounds: boolean;
  isBackgrounded: boolean;
  appState: AppStateStatus;
  isOnline: boolean;
}

const BatteryAndMotionContext = createContext<BatteryAndMotionValue | null>(null);

export function BatteryAndMotionProvider({ children }: { children: React.ReactNode }) {
  const systemReducedMotion = useReducedMotion();
  const [batteryLevel, setBatteryLevel] = useState<number>(1);
  const [batteryState, setBatteryState] = useState<string>("unknown");
  const [lowPowerMode, setLowPowerMode] = useState<boolean>(false);
  const [appState, setAppState] = useState<AppStateStatus>(
    (AppState.currentState as AppStateStatus | null) ?? "active"
  );
  const [isOnline, setIsOnline] = useState<boolean>(true);

  useEffect(() => {
    let mounted = true;

    const applyPowerState = (state: Partial<PowerState>) => {
      if (!mounted) return;
      if (typeof state.batteryLevel === "number") {
        setBatteryLevel(state.batteryLevel);
      }
      if (typeof state.batteryState === "string") {
        setBatteryState(state.batteryState);
      }
      if (typeof state.lowPowerMode === "boolean") {
        setLowPowerMode(state.lowPowerMode);
      }
    };

    DeviceInfo.getPowerState()
      .then(applyPowerState)
      .catch(() => {});

    const emitter =
      Platform.OS === "ios" && NativeModules.RNDeviceInfo
        ? new NativeEventEmitter(NativeModules.RNDeviceInfo)
        : DeviceEventEmitter;

    const powerSub = emitter.addListener(
      "RNDeviceInfo_powerStateDidChange",
      (state: Partial<PowerState>) => {
        if (state) applyPowerState(state);
      }
    );

    const levelSub = emitter.addListener(
      "RNDeviceInfo_batteryLevelDidChange",
      (level: number) => {
        if (mounted && typeof level === "number") {
          setBatteryLevel(level);
        }
      }
    );

    return () => {
      mounted = false;
      powerSub.remove();
      levelSub.remove();
    };
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => {
      setAppState(next);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      const online = state.isConnected !== false && state.isInternetReachable !== false;
      setIsOnline(online);
    });
    return () => unsub();
  }, []);

  const isLowBatteryNotCharging =
    batteryLevel >= 0 &&
    batteryLevel < 0.2 &&
    batteryState !== "charging" &&
    batteryState !== "full";

  const isPowerSaver = lowPowerMode || isLowBatteryNotCharging;
  const isBackgrounded = appState !== "active";
  const shouldReduceMotion = systemReducedMotion || isPowerSaver;
  const allowLoopingAnimations = !shouldReduceMotion && !isBackgrounded;
  const useStaticBackgrounds = isPowerSaver;

  const value = useMemo<BatteryAndMotionValue>(
    () => ({
      batteryLevel,
      batteryState,
      lowPowerMode,
      isPowerSaver,
      systemReducedMotion,
      shouldReduceMotion,
      allowLoopingAnimations,
      useStaticBackgrounds,
      isBackgrounded,
      appState,
      isOnline,
    }),
    [
      batteryLevel,
      batteryState,
      lowPowerMode,
      isPowerSaver,
      systemReducedMotion,
      shouldReduceMotion,
      allowLoopingAnimations,
      useStaticBackgrounds,
      isBackgrounded,
      appState,
      isOnline,
    ]
  );

  return (
    <BatteryAndMotionContext.Provider value={value}>
      {children}
    </BatteryAndMotionContext.Provider>
  );
}

export function useBatteryAndMotion(): BatteryAndMotionValue {
  const ctx = useContext(BatteryAndMotionContext);
  if (!ctx) {
    throw new Error("useBatteryAndMotion must be used within BatteryAndMotionProvider");
  }
  return ctx;
}
