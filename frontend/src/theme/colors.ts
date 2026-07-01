// Central color tokens for FinVault. Dark is primary personality (glass/luxe),
// light kept minimal for the mode toggle.

export type ThemeMode = "light" | "dark";

export const darkTheme = {
  mode: "dark" as ThemeMode,
  bg: "#050505",
  bgSecondary: "#0F0F0F",
  bgTertiary: "#1A1A1A",
  text: "#F5F5F5",
  textSecondary: "#D4D4D4",
  textMuted: "#A3A3A3",
  brand: "#00D084",
  brandStrong: "#10B981",
  brandTint: "#065F46",
  onBrand: "#000000",
  success: "#00D084",
  warning: "#F59E0B",
  error: "#EF4444",
  border: "#262626",
  borderStrong: "#404040",
  divider: "#1F1F1F",
  glassFill: "rgba(15,15,15,0.55)",
  glassBorder: "rgba(255,255,255,0.08)",
  overlay: "rgba(0,0,0,0.6)",
};

export const lightTheme = {
  mode: "light" as ThemeMode,
  bg: "#FAFAFA",
  bgSecondary: "#FFFFFF",
  bgTertiary: "#F5F5F5",
  text: "#171717",
  textSecondary: "#262626",
  textMuted: "#525252",
  brand: "#059669",
  brandStrong: "#10B981",
  brandTint: "#D1FAE5",
  onBrand: "#FFFFFF",
  success: "#059669",
  warning: "#D97706",
  error: "#DC2626",
  border: "#E5E5E5",
  borderStrong: "#D4D4D4",
  divider: "#E5E5E5",
  glassFill: "rgba(255,255,255,0.7)",
  glassBorder: "rgba(0,0,0,0.06)",
  overlay: "rgba(0,0,0,0.4)",
};

export type Theme = typeof darkTheme;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, "2xl": 32, "3xl": 48 };
export const radius = { sm: 6, md: 12, lg: 20, pill: 999 };
export const font = {
  sm: 12,
  base: 14,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
  "4xl": 40,
};
