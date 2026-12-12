import { useEffect, useRef } from "react";
import { Animated, PanResponder, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  title: string;
  body: string;
  onHide: () => void;
};

// Slides down from the top, swipe up to dismiss, hides itself after 5s.
export function InAppBanner({ title, body, onHide }: Props) {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(-160)).current;

  const hide = () => {
    Animated.timing(translateY, { toValue: -160, duration: 200, useNativeDriver: true }).start(onHide);
  };

  useEffect(() => {
    Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start();
    const timer = setTimeout(hide, 5000);
    return () => clearTimeout(timer);
  }, []);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4,
      onPanResponderMove: (_, g) => {
        if (g.dy < 0) translateY.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy < -40) hide();
        else Animated.spring(translateY, { toValue: 0, useNativeDriver: true }).start();
      },
    }),
  ).current;

  return (
    <Animated.View {...pan.panHandlers} style={[styles.wrap, { top: insets.top + 8, transform: [{ translateY }] }]}>
      <View style={styles.card}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.body}>{body}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 12, right: 12, zIndex: 100 },
  card: {
    backgroundColor: "#111827",
    borderRadius: 16,
    padding: 14,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  title: { color: "white", fontWeight: "700", fontSize: 15 },
  body: { color: "#D1D5DB", marginTop: 2 },
});
