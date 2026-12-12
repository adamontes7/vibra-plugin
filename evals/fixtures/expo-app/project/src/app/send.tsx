import { useState } from "react";
import { Animated, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { BALANCE, requestMoney } from "../lib/api";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "⌫"];
const MAX_AMOUNT = 5000;

export default function SendScreen() {
  const [mode, setMode] = useState<"send" | "request">("send");
  const [amount, setAmount] = useState("");
  const [to, setTo] = useState("");
  const [warning, setWarning] = useState<string | null>(null);
  const [requested, setRequested] = useState(false);
  const shake = useState(() => new Animated.Value(0))[0];

  const rejectKey = () => {
    Animated.sequence([
      Animated.timing(shake, { toValue: 8, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -8, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const press = (key: string) => {
    setWarning(null);
    if (key === "⌫") {
      setAmount((a) => a.slice(0, -1));
      return;
    }
    const next = amount + key;
    const invalid = (key === "." && amount.includes(".")) || /\.\d{3}$/.test(next) || Number(next) > MAX_AMOUNT;
    if (invalid) {
      rejectKey();
      return;
    }
    setAmount(next);
  };

  const review = async () => {
    const value = Number(amount);
    if (!value || !to.trim()) return;

    if (mode === "request") {
      await requestMoney(value, to);
      setRequested(true);
      setTimeout(() => router.back(), 1200);
      return;
    }

    if (value > BALANCE) {
      setWarning(`That's more than your balance of $${BALANCE.toFixed(2)}. The rest will come from your linked card.`);
      return;
    }
    router.push({ pathname: "/confirm", params: { amount: value.toFixed(2), to } });
  };

  return (
    <View style={styles.screen}>
      <View style={styles.segment}>
        {(["send", "request"] as const).map((m) => (
          <Pressable key={m} onPress={() => setMode(m)} style={[styles.segmentItem, mode === m && styles.segmentActive]}>
            <Text style={{ fontWeight: "600", textTransform: "capitalize" }}>{m}</Text>
          </Pressable>
        ))}
      </View>

      <TextInput style={styles.to} placeholder="Name, @username or phone" value={to} onChangeText={setTo} autoCapitalize="none" />

      <Animated.Text style={[styles.amount, { transform: [{ translateX: shake }] }]}>${amount || "0"}</Animated.Text>
      {warning && <Text style={styles.warning}>{warning}</Text>}
      {requested && <Text style={styles.requested}>Request sent to {to}</Text>}

      <View style={styles.keypad}>
        {KEYS.map((k) => (
          <Pressable key={k} onPress={() => press(k)} style={({ pressed }) => [styles.key, pressed && { opacity: 0.4 }]}>
            <Text style={styles.keyText}>{k}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable style={styles.cta} onPress={review}>
        <Text style={styles.ctaText}>{mode === "send" ? "Review payment" : "Request"}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "white", padding: 16 },
  segment: { flexDirection: "row", backgroundColor: "#F3F4F6", borderRadius: 12, padding: 4 },
  segmentItem: { flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: 8 },
  segmentActive: { backgroundColor: "white" },
  to: { marginTop: 16, borderWidth: 1, borderColor: "#E5E7EB", borderRadius: 12, padding: 12 },
  amount: { fontSize: 56, fontWeight: "800", textAlign: "center", marginVertical: 24 },
  warning: { backgroundColor: "#FEF3C7", color: "#92400E", padding: 12, borderRadius: 12, marginBottom: 8 },
  requested: { backgroundColor: "#D1FAE5", color: "#065F46", padding: 12, borderRadius: 12, marginBottom: 8, textAlign: "center" },
  keypad: { flexDirection: "row", flexWrap: "wrap", marginTop: "auto" },
  key: { width: "33.33%", alignItems: "center", paddingVertical: 16 },
  keyText: { fontSize: 26, fontWeight: "500" },
  cta: { backgroundColor: "#4F46E5", borderRadius: 14, paddingVertical: 16, alignItems: "center", marginTop: 8 },
  ctaText: { color: "white", fontWeight: "700", fontSize: 16 },
});
