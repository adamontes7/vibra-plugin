import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { BALANCE, fetchTransactions, type Transaction } from "../../lib/api";

export default function HomeScreen() {
  const [items, setItems] = useState<Transaction[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTransactions().then(setItems).catch(() => setError("Couldn't load your activity"));
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const next = await fetchTransactions();
      setItems(next);
      setError(null);
    } catch (e) {
      setError("Couldn't refresh. Check your connection and pull to try again.");
    } finally {
      setRefreshing(false);
    }
  }, []);

  return (
    <FlatList
      style={styles.screen}
      data={items.slice(0, 5)}
      keyExtractor={(t) => t.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      ListHeaderComponent={
        <View>
          <View style={styles.balanceCard}>
            <Text style={styles.balanceLabel}>Balance</Text>
            <Text style={styles.balance}>${BALANCE.toFixed(2)}</Text>
            <Pressable style={styles.sendButton} onPress={() => router.push("/send")}>
              <Text style={styles.sendText}>Send or request</Text>
            </Pressable>
          </View>
          {error && <Text style={styles.error}>{error}</Text>}
          <Text style={styles.section}>Recent</Text>
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.note}>{item.note}</Text>
          </View>
          <Text style={[styles.amount, item.amount > 0 && styles.positive]}>
            {item.amount > 0 ? "+" : "-"}${Math.abs(item.amount).toFixed(2)}
          </Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#F9FAFB" },
  balanceCard: { margin: 16, padding: 20, borderRadius: 20, backgroundColor: "#4F46E5" },
  balanceLabel: { color: "#C7D2FE" },
  balance: { color: "white", fontSize: 36, fontWeight: "800", marginVertical: 4 },
  sendButton: { marginTop: 12, backgroundColor: "white", borderRadius: 12, paddingVertical: 12, alignItems: "center" },
  sendText: { color: "#4F46E5", fontWeight: "700" },
  error: { marginHorizontal: 16, padding: 12, borderRadius: 12, backgroundColor: "#FEE2E2", color: "#B91C1C" },
  section: { marginHorizontal: 16, marginTop: 16, marginBottom: 8, fontWeight: "700", color: "#6B7280" },
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, backgroundColor: "white" },
  name: { fontWeight: "600" },
  note: { color: "#6B7280", fontSize: 13 },
  amount: { fontWeight: "600" },
  positive: { color: "#059669" },
});
