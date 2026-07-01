import { Tabs, useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { BlurView } from "expo-blur";

import { useTheme } from "@/src/theme/ThemeProvider";

export default function TabsLayout() {
  const { theme, mode } = useTheme();
  const router = useRouter();

  const onFabPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    router.push("/add");
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarShowLabel: true,
          tabBarActiveTintColor: theme.brand,
          tabBarInactiveTintColor: theme.textMuted,
          tabBarStyle: {
            position: "absolute",
            left: 12,
            right: 12,
            bottom: 12,
            height: 68,
            borderRadius: 24,
            borderTopWidth: 0,
            borderWidth: 1,
            borderColor: theme.glassBorder,
            backgroundColor: theme.mode === "dark" ? "rgba(15,15,15,0.85)" : "rgba(255,255,255,0.92)",
            elevation: 0,
            paddingBottom: 8,
            paddingTop: 8,
          },
          tabBarBackground: () => (
            <BlurView
              intensity={40}
              tint={mode === "dark" ? "dark" : "light"}
              style={{ flex: 1, borderRadius: 24, overflow: "hidden" }}
            />
          ),
          tabBarLabelStyle: { fontSize: 10, fontWeight: "500" },
        }}
      >
        <Tabs.Screen
          name="dashboard"
          options={{
            title: "Home",
            tabBarIcon: ({ color }) => <Feather name="grid" size={22} color={color} />,
            tabBarButtonTestID: "tab-dashboard",
          }}
        />
        <Tabs.Screen
          name="accounts"
          options={{
            title: "Accounts",
            tabBarIcon: ({ color }) => <Feather name="credit-card" size={22} color={color} />,
            tabBarButtonTestID: "tab-accounts",
          }}
        />
        <Tabs.Screen
          name="add-placeholder"
          options={{
            title: "",
            tabBarIcon: () => null,
            tabBarButton: () => <View style={{ width: 56 }} />,
          }}
        />
        <Tabs.Screen
          name="portfolio"
          options={{
            title: "Portfolio",
            tabBarIcon: ({ color }) => <Feather name="trending-up" size={22} color={color} />,
            tabBarButtonTestID: "tab-portfolio",
          }}
        />
        <Tabs.Screen
          name="more"
          options={{
            title: "More",
            tabBarIcon: ({ color }) => <Feather name="more-horizontal" size={22} color={color} />,
            tabBarButtonTestID: "tab-more",
          }}
        />
      </Tabs>

      {/* Central Floating Action Button */}
      <View style={styles.fabHost}>
        <Pressable
          testID="add-transaction-fab"
          onPress={onFabPress}
          style={({ pressed }) => [
            styles.fab,
            { backgroundColor: theme.brand, transform: [{ scale: pressed ? 0.96 : 1 }] },
          ]}
        >
          <Feather name="plus" size={26} color={theme.onBrand} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fabHost: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 40,
    alignItems: "center",
    pointerEvents: "box-none",
  },
  fab: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 6px 16px rgba(0, 208, 132, 0.5)",
    elevation: 12,
  },
});
