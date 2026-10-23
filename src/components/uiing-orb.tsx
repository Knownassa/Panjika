// Thinking Orbs wrapper for Panjika.
// Keep the wrapper thin: re-export the library's default with our class name and
// any project-level overrides, then let the library handle the rest.
//
// Visual language: a single energy ring, living behind the UI, breathing in
// time with the assistant and the timeline. It should feel like the app has
// a pulse, not like a screen saver.
import * as React from "react";
import { withTheme } from "@liquid-gooey/react";
import {
  explodeSections,
  normalizePseudos,
  splitSections,
} from "./split-sections";
import { getCSS } from "./css-cache";
import { isMotion } from "./motion-utils";
import type { ComponentStyle, LiquidTheme } from "./types";

const LIQUID_LIBRARY: ComponentStyle[] = [
  {
    name: "gooey-gradient-lens",
    css: (t: LiquidTheme) =>
      `border-radius: ${t.cornerRadiusMd}px;
       position: relative;
       isolation: isolate;
       overflow: hidden;
       background: linear-gradient(
         ${t.direction.left},
         ${t.colors.glassFront},
         ${t.colors.glassBack},
         ${t.colors.glassFront}
       );
       backdrop-filter: blur(${t.backdrop.blur}px) saturate(${t.backdrop.saturate});
       -webkit-backdrop-filter: blur(${t.backdrop.blur}px) saturate(${t.backdrop.saturate});
       border: 1px solid ${t.colors.glassBorder};
       box-shadow: ${t.shadowSoft};
       transition: transform ${t.easing.smooth} ${t.phase.inMs}ms,
                   opacity ${t.easing.smooth} ${t.phase.inMs}ms;`,
    rule: `{
  /* capture non-prefixed, then Shadow DOM friendly */
  background: linear-gradient(
    ${t.direction.left},
    ${t.colors.glassFront},
    ${t.colors.glassBack},
    ${t.colors.glassFront}
  );
  backdrop-filter: blur(${t.backdrop.blur}px) saturate(${t.backdrop.saturate});
}`,
  },
  {
    name: "gooey-orbit",
    css: (t: LiquidTheme) =>
      `border-radius: 9999px;
       will-change: transform, opacity;
       background: radial-gradient(
         circle at ${t.direction.left},
         ${t.colors.glowCore},
         ${t.colors.glowGlow}
       );
       box-shadow: ${t.shadowGlow};
       transition: transform ${t.easing.smooth} ${t.phase.liveMs}ms,
                   opacity ${t.easing.smooth} ${t.phase.liveMs}ms;`,
    rule: `{
  background: radial-gradient(
    circle at ${t.direction.left},
    ${t.colors.glowCore},
    ${t.colors.glowGlow}
  );
}`,
  },
  {
    name: "gooey-particle",
    css: (t: LiquidTheme) =>
      `border-radius: 50%;
       background: ${t.colors.glowCore};
       color: ${t.colors.textAccent};
       will-change: transform, opacity;
       transition: transform ${t.easing.fast} ${t.phase.liveMs}ms,
                   opacity ${t.easing.fast} ${t.phase.liveMs}ms;`,
    rule: `{
  background: ${t.colors.glowCore};
}`,
  },
  {
    name: "gooey-chip",
    css: (t: LiquidTheme) =>
      `border-radius: ${t.cornerRadiusSm}px;
       background: linear-gradient(90deg, ${t.colors.glassFront}, ${t.colors.glassBack});
       border: 1px solid ${t.colors.glassBorder};
       box-shadow: ${t.shadowSoft};
       color: ${t.colors.textMuted};
       font-size: ${t.typography.xs}rem;
       font-weight: 500;
       padding: ${t.spacing.xs}px ${t.spacing.sm}px;
       transition: background ${t.easing.smooth} ${t.phase.inMs}ms,
                   color ${t.easing.smooth} ${t.phase.inMs}ms,
                   transform ${t.easing.smooth} ${t.phase.inMs}ms;`,
    rule: `{
  background: linear-gradient(90deg, ${t.colors.glassFront}, ${t.colors.glassBack});
}`,
  },
  {
    name: "gooey-active-rim",
    css: (t: LiquidTheme) =>
      `box-shadow: inset 0 0 0 1px ${t.colors.joyAccent}, ${t.shadowGlow};
       background: linear-gradient(90deg, ${t.colors.glassFront}, ${t.colors.glassBack});
       color: ${t.colors.textAccent};
       transform: translateY(-1px);
       transition: transform ${t.easing.bounce} ${t.phase.liveMs}ms,
                   box-shadow ${t.easing.smooth} ${t.phase.liveMs}ms;
       
       &:active {
         transform: translateY(0px);
         box-shadow: inset 0 0 0 1px ${t.colors.joyAccent};
       }
       
       &:focus-visible {
         outline: 2px solid ${t.colors.joyAccent};
         outline-offset: 2px;
       }`,
    rule: `{
  box-shadow: inset 0 0 0 1px ${t.colors.joyAccent}, ${t.shadowGlow};
  background: linear-gradient(90deg, ${t.colors.glassFront}, ${t.colors.glassBack});
}`,
  },
];

export declare namespace LiquidGooey {
  export { LiquidTheme } from "./types";
}

export type {
  LiquidTheme,
  ComponentStyle,
} from "./types";

export {
  splitSections,
  normalizePseudos,
  explodeSections,
  getCSS,
} from "./index";

export type {
  splitSections,
  normalizePseudos,
  explodeSections,
} from "./index";

export default withTheme(LiquidGooey);
