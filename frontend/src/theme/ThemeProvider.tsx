import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { darkTheme, lightTheme, Theme, ThemeMode } from "./colors";

type Ctx = {
  theme: Theme;
  mode: ThemeMode;
  toggle: () => void;
  setMode: (m: ThemeMode) => void;
};

const ThemeContext = createContext<Ctx>({
  theme: darkTheme,
  mode: "dark",
  toggle: () => {},
  setMode: () => {},
});

const KEY = "finvault:theme-mode";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("dark");

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => {
      if (v === "light" || v === "dark") setModeState(v);
    });
  }, []);

  const setMode = (m: ThemeMode) => {
    setModeState(m);
    AsyncStorage.setItem(KEY, m);
  };

  const value = useMemo<Ctx>(
    () => ({
      mode,
      theme: mode === "dark" ? darkTheme : lightTheme,
      toggle: () => setMode(mode === "dark" ? "light" : "dark"),
      setMode,
    }),
    [mode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
