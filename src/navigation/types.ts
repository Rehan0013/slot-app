import type { NavigatorScreenParams } from "@react-navigation/native";

export type MainTabParamList = {
  Dashboard: undefined;
  Activity: undefined;
  Analytics: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  Welcome: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  SlotDetails: { id: string };
  NewSlot: undefined;
  EditSlot: { id: string };
  ManageSlots: undefined;
  Terms: undefined;
};
