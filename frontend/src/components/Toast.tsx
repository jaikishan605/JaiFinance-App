import React from "react";
import { StyleSheet, Text, View } from "react-native";

// Extremely small custom toast (no external deps): just re-export a simple API.
// We implement it in-tree via context so the app stays offline-only.

type ToastMessage = { id: number; text: string; type?: "success" | "error" | "info" };

const listeners: ((m: ToastMessage) => void)[] = [];
let counter = 1;

export const toast = {
  show(text: string, type: ToastMessage["type"] = "info") {
    const msg = { id: counter++, text, type };
    listeners.forEach((l) => l(msg));
  },
  success(text: string) { this.show(text, "success"); },
  error(text: string) { this.show(text, "error"); },
};

export function ToastHost() {
  const [items, setItems] = React.useState<ToastMessage[]>([]);
  React.useEffect(() => {
    const l = (m: ToastMessage) => {
      setItems((it) => [...it, m]);
      setTimeout(() => setItems((it) => it.filter((x) => x.id !== m.id)), 2200);
    };
    listeners.push(l);
    return () => {
      const idx = listeners.indexOf(l);
      if (idx >= 0) listeners.splice(idx, 1);
    };
  }, []);

  return (
    <View style={styles.host}>
      {items.map((m) => (
        <View
          key={m.id}
          style={[
            styles.toast,
            m.type === "success" && { borderColor: "#00D084" },
            m.type === "error" && { borderColor: "#EF4444" },
          ]}
        >
          <Text style={{ color: "#F5F5F5", fontSize: 14 }}>{m.text}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: "absolute",
    top: 60,
    left: 16,
    right: 16,
    zIndex: 9999,
    alignItems: "center",
    gap: 8,
    pointerEvents: "none",
  },
  toast: {
    backgroundColor: "rgba(15,15,15,0.95)",
    borderColor: "rgba(255,255,255,0.15)",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    maxWidth: "100%",
  },
});
