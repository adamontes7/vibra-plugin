import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { sendPayment } from "../lib/api";

type State = { kind: "review" } | { kind: "processing" } | { kind: "success"; ref: string } | { kind: "failed"; reason: string };

export default function ConfirmScreen() {
  const { amount, to } = useLocalSearchParams<{ amount: string; to: string }>();
  const [state, setState] = useState<State>({ kind: "review" });

  const pay = async () => {
    setState({ kind: "processing" });
    const result = await sendPayment(Number(amount), to);
    if (result.ok) {
      setState({ kind: "success", ref: result.ref });
    } else {
      setState({ kind: "failed", reason: result.reason });
    }
  };

  if (state.kind === "success") {
    return (
      <View style={[styles.screen, styles.center]}>
        <View style={styles.check}>
          <Text style={{ color: "white", fontSize: 40 }}>✓</Text>
        </View>
        <Text style={styles.title}>Paid ${amount}</Text>
        <Text style={styles.sub}>
          {to} will see it right away. Ref {state.ref}
        </Text>
        <Pressable style={styles.cta} onPress={() => router.dismissAll()}>
          <Text style={styles.ctaText}>Done</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.label}>You're paying</Text>
      <Text style={styles.big}>${amount}</Text>
      <Text style={styles.sub}>to {to}</Text>

      {state.kind === "failed" && <Text style={styles.failed}>{state.reason}</Text>}

      <Pressable style={[styles.cta, state.kind === "processing" && { opacity: 0.7 }]} onPress={pay} disabled={state.kind === "processing"}>
        {state.kind === "processing" ? <ActivityIndicator color="white" /> : <Text style={styles.ctaText}>Pay ${amount}</Text>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "white", padding: 24 },
  center: { alignItems: "center", justifyContent: "center" },
  label: { color: "#6B7280", marginTop: 24 },
  big: { fontSize: 48, fontWeight: "800", marginVertical: 4 },
  sub: { color: "#6B7280", textAlign: "center" },
  failed: { marginTop: 24, backgroundColor: "#FEE2E2", color: "#B91C1C", padding: 12, borderRadius: 12 },
  check: { width: 88, height: 88, borderRadius: 44, backgroundColor: "#059669", alignItems: "center", justifyContent: "center", marginBottom: 16 },
  title: { fontSize: 28, fontWeight: "800" },
  cta: { marginTop: "auto", alignSelf: "stretch", backgroundColor: "#4F46E5", borderRadius: 14, paddingVertical: 16, alignItems: "center" },
  ctaText: { color: "white", fontWeight: "700", fontSize: 16 },
});
