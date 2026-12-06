"use client";

import { useEffect } from "react";

export type Theme = "dark";
export const THEME_STORAGE_KEY = "urxo-theme";

export function applyTheme(_theme: Theme) {
  document.documentElement.dataset.theme = "dark";
}

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.dataset.theme = "dark";
  }, []);
  return children;
}
