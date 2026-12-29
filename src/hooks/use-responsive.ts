import { useWindowDimensions } from "react-native";

export interface ResponsiveLayout {
  width: number;
  height: number;
  isTablet: boolean;
  isLargeTablet: boolean;
  contentMaxWidth: number;
  formMaxWidth: number;
  numSlotColumns: 1 | 2;
  chartMaxWidth: number;
}

export function useResponsiveLayout(): ResponsiveLayout {
  const { width, height } = useWindowDimensions();
  const isTablet = width >= 680;
  const isLargeTablet = width >= 980;

  return {
    width,
    height,
    isTablet,
    isLargeTablet,
    contentMaxWidth: isLargeTablet ? 1040 : isTablet ? 860 : width,
    formMaxWidth: isTablet ? 640 : width,
    numSlotColumns: isTablet ? 2 : 1,
    chartMaxWidth: isTablet ? 780 : 460,
  };
}
