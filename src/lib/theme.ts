import { useApp } from "./store";

export function isDark(theme: "light" | "dark" | "system") {
  if (theme === "dark") return true;
  if (theme === "light" || typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Applies the stored theme to <html>. Call from useEffect / event handlers only. */
export function applyTheme(theme: "light" | "dark" | "system") {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", isDark(theme));
}

/** Live-follows the OS setting while theme is "system". Returns a cleanup fn. */
export function watchSystemTheme() {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onChange = () => applyTheme(useApp.getState().settings.theme);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
