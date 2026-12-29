import { useCallback, useEffect, useRef, useState } from "react";
import {
  Keyboard,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  type ScrollView,
  type View,
} from "react-native";

export function useKeyboardScroll(topAnchorOffset = 148) {
  const scrollRef = useRef<ScrollView | null>(null);
  const currentScrollY = useRef(0);
  const focusedRef = useRef<React.RefObject<View | null> | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const performScroll = useCallback(
    (targetRef: React.RefObject<View | null> | null) => {
      const node = targetRef?.current;
      const scroller = scrollRef.current;
      if (!node || !scroller) return;

      node.measureInWindow((_x, y) => {
        if (typeof y !== "number" || Number.isNaN(y)) return;
        const delta = y - topAnchorOffset;
        if (Math.abs(delta) < 12) return;
        const nextY = Math.max(0, currentScrollY.current + delta);
        scroller.scrollTo({ y: nextY, animated: true });
      });
    },
    [topAnchorOffset]
  );

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates?.height ?? 300);
      if (focusedRef.current) {
        setTimeout(() => {
          performScroll(focusedRef.current);
        }, 60);
      }
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
      focusedRef.current = null;
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [performScroll]);

  const handleScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    currentScrollY.current = e.nativeEvent.contentOffset.y;
  }, []);

  const focusField = useCallback(
    (targetRef: React.RefObject<View | null>) => {
      focusedRef.current = targetRef;
      setTimeout(() => {
        performScroll(targetRef);
      }, 90);
    },
    [performScroll]
  );

  return {
    scrollRef,
    keyboardHeight,
    isKeyboardOpen: keyboardHeight > 0,
    handleScroll,
    focusField,
  };
}
