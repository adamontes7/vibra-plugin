import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";

type Prefs = { faceId: boolean; push: boolean; roundUps: boolean };

const rows: { key: keyof Prefs; label: string; hint: string }[] = [
  { key: "faceId", label: "Face ID for payments", hint: "Ask for Face ID before money leaves your account" },
  { key: "push", label: "Push notifications", hint: "When someone pays or requests money" },
  { key: "roundUps", label: "Round-ups", hint: "Round purchases up and save the change" },
];

export default function SettingsScreen() {
  const [prefs, setPrefs] = useState<Prefs>({ faceId: true, push: true, roundUps: false });

  const setPref = (key: keyof Prefs, value: boolean) => setPrefs((p) => ({ ...p, [key]: value }));

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: 16, gap: 12 }}>
      {rows.map((r) => (
        <View key={r.key} style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>{r.label}</Text>
            <Text style={styles.hint}>{r.hint}</Text>
          </View>
          <Switch value={prefs[r.key]} onValueChange={(v) => setPref(r.key, v)} trackColor={{ true: "#4F46E5" }} />
        </View>
      ))}

      <Pressable
        style={styles.signOut}
        onPress={() =>
          Alert.alert("Sign out?", "You'll need your passcode to sign back in.", [
            { text: "Cancel", style: "cancel" },
            { text: "Sign out", style: "destructive" },
          ])
        }
      >
        <Text style={{ color: "#DC2626", fontWeight: "600" }}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F9FAFB" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "white", borderRadius: 16, padding: 16 },
  label: { fontWeight: "600" },
  hint: { color: "#6B7280", fontSize: 13, marginTop: 2 },
  signOut: { marginTop: 12, alignItems: "center", padding: 16, backgroundColor: "white", borderRadius: 16 },
});
