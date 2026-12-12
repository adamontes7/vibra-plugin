import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { InAppBanner } from "../components/InAppBanner";
import { useIncomingPayments } from "../lib/useIncomingPayments";

export default function RootLayout() {
  const { latest, clear } = useIncomingPayments();

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1 }}>
        <Stack screenOptions={{ headerShadowVisible: false }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="send" options={{ title: "Send or request", presentation: "modal" }} />
          <Stack.Screen name="confirm" options={{ title: "Confirm payment" }} />
        </Stack>
        {latest && (
          <InAppBanner
            key={latest.id}
            title={`${latest.from} sent you $${latest.amount.toFixed(2)}`}
            body={latest.note}
            onHide={clear}
          />
        )}
        <StatusBar style="dark" />
      </View>
    </SafeAreaProvider>
  );
}
