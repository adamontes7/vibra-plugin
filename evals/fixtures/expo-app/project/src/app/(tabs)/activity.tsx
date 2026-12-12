import { useEffect, useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { fetchTransactions, type Transaction } from "../../lib/api";

export default function ActivityScreen() {
  const [items, setItems] = useState<Transaction[]>([]);
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    fetchTransactions().then(setItems).catch(() => {});
  }, []);

  const hide = (t: Transaction) => {
    setItems((list) => list.filter((i) => i.id !== t.id));
    setSelected(null);
  };

  const copyRef = (t: Transaction) => {
    // TODO: use expo-clipboard
    setCopied(t.id);
    setSelected(null);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={items}
        keyExtractor={(t) => t.id}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        renderItem={({ item }) => (
          <Pressable
            onLongPress={() => setSelected(item)}
            delayLongPress={350}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.note}>
                {item.note} · {item.date}
              </Text>
            </View>
            <Text style={[styles.amount, item.amount > 0 && styles.positive]}>
              {item.amount > 0 ? "+" : "-"}${Math.abs(item.amount).toFixed(2)}
            </Text>
            {copied === item.id && <Text style={styles.copied}>Copied</Text>}
          </Pressable>
        )}
      />

      <Modal visible={!!selected} transparent animationType="fade" onRequestClose={() => setSelected(null)}>
        <Pressable style={styles.backdrop} onPress={() => setSelected(null)}>
          <View style={styles.menu}>
            <Text style={styles.menuTitle}>{selected?.name}</Text>
            <Pressable style={styles.menuItem} onPress={() => selected && copyRef(selected)}>
              <Text>Copy reference</Text>
            </Pressable>
            <Pressable style={styles.menuItem} onPress={() => selected && hide(selected)}>
              <Text style={{ color: "#DC2626" }}>Hide from activity</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "white" },
  row: { flexDirection: "row", alignItems: "center", padding: 16, gap: 8 },
  pressed: { backgroundColor: "#F3F4F6" },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: "#E5E7EB", marginLeft: 16 },
  name: { fontWeight: "600" },
  note: { color: "#6B7280", fontSize: 13 },
  amount: { fontWeight: "600" },
  positive: { color: "#059669" },
  copied: { color: "#4F46E5", fontSize: 12 },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "flex-end" },
  menu: { backgroundColor: "white", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, paddingBottom: 40 },
  menuTitle: { fontWeight: "700", marginBottom: 8, color: "#6B7280" },
  menuItem: { paddingVertical: 14 },
});
