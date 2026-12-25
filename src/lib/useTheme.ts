import { useCallback, useEffect, useState } from "react";
import { runTransition } from "./motion";

export type Theme = "light" | "dark";

/** Theme lives on <html data-theme>. Starts from the system preference; switching crossfades. */
export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(() => {
    const stored = localStorage.getItem("sarvaght_theme");
    if (stored === "dark" || stored === "light") return stored;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  // First paint. Later changes are also written inside the transition, so both states can be captured.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    // Browser chrome (the Android status bar) follows the page background token.
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(root).getPropertyValue("--color-bg").trim();
  }, [theme]);

  const toggle = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    localStorage.setItem("sarvaght_theme", next);
    runTransition("theme", () => {
      setTheme(next);
      document.documentElement.dataset.theme = next;
    });
  }, [theme]);

  return [theme, toggle];
}
