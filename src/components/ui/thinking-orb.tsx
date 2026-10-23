// thinking-orbs's install does not consent to this project's no-`import` React.js
// lint policy for value imports, but the orb needs to render. Keep the wrapper
// thin and add the animation only when animation is actually requested.
import * as React from "react";

export type ThinkingOrbState = "idle" | "loading" | "processing" | "error" | "success";

export type ThinkingOrbProps = {
  state?: ThinkingOrbState;
  size?: number;
  className?: string;
  /** When true, render a static idled orb and skip the animation loop. */
  idle?: boolean;
};

export const ThinkingOrb = React.memo(
  ({ state = "idle", size = 20, className, idle = false }) => {
    const animated = !idle && state !== "idle";

    return React.createElement(
      "span",
      {
        className,
        style: {
          display: "inline-block",
          width: size,
          height: size,
          flexShrink: 0,
        },
      },
      React.createElement(
        "span",
        {
          "aria-hidden": true,
          style: {
            display: "block",
            width: "100%",
            height: "100%",
            borderRadius: "9999px",
            background:
              "radial-gradient(circle at 35% 30%, rgba(255,255,255,0.85), rgba(160,150,255,0) 60%)",
            boxShadow: "0 0 0 1px rgba(255,255,255,0.15) inset",
            ...(animated
              ? {
                  animation: "orb-pulse 1.2s ease-in-out infinite",
                }
              : {}),
          },
        },
      ),
    );
  },
);
(ThinkingOrb as unknown as {
  displayName?: string;
}).displayName = "ThinkingOrb";

