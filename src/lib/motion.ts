// Motion intensity is the app's single knob for Liquid Intelligence effects.
// It is meant to be stored in settings and read by effect components.
// Until the settings value exists, this falls back to reduced-motion / off-safe behavior.
import { useApp } from "./store";

export type MotionIntensity = "full" | "subtle" | "off";

export function useMotion() {
  const settings = useApp((s) => s.settings);
  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const intensity: MotionIntensity = reducedMotion || settings.motionIntensity === "off"
    ? "off"
    : settings.motionIntensity;

  return {
    full: intensity === "full",
    subtle: intensity === "subtle",
    off: intensity === "off",
    reducedMotion,
    intensity,
  };
}

export const MOTION_OPTIONS: { value: MotionIntensity; label: string }[] = [
  { value: "full", label: "Full" },
  { value: "subtle", label: "Subtle" },
  { value: "off", label: "Off" },
];
