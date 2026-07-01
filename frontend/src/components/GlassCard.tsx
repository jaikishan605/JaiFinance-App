import React from "react";
import { StyleSheet, View, ViewProps, ViewStyle } from "react-native";
import { BlurView } from "expo-blur";
import { useTheme } from "@/src/theme/ThemeProvider";
import { radius } from "@/src/theme/colors";

type Props = ViewProps & {
  intensity?: number;
  tint?: "dark" | "light" | "default";
  style?: ViewStyle | ViewStyle[];
  padded?: boolean;
  radiusKey?: keyof typeof radius;
};

// Glass card: BlurView + translucent fill + faint 1px border.
// Falls back gracefully on Android (BlurView still works, just less crisp).
export function GlassCard({ children, style, padded, radiusKey = "lg", intensity = 40, ...rest }: Props) {
  const { theme, mode } = useTheme();
  return (
    <View
      style={[
        {
          borderRadius: radius[radiusKey],
          borderWidth: 1,
          borderColor: theme.glassBorder,
          overflow: "hidden",
          backgroundColor: theme.glassFill,
        },
        padded && { padding: 16 },
        style,
      ]}
      {...rest}
    >
      <BlurView
        intensity={intensity}
        tint={mode === "dark" ? "dark" : "light"}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}
