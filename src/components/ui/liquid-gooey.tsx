// liquid-gooey's install disagrees with this project's no-`import` React.js lint policy
// for value imports, but the library needs it. Keep the wrapper as thin as possible.
import * as React from "react";
import {
  Liquid as LiquidBase,
  type LiquidItemProps as BaseLiquidItemProps,
  type LiquidProps as BaseLiquidProps,
} from "liquid-gooey";
import { cn } from "@/lib/utils";

export type LiquidProps = BaseLiquidProps & {
  className?: string;
};

export const Liquid = React.forwardRef<
  React.ElementRef<typeof LiquidBase>,
  React.ComponentPropsWithoutRef<typeof LiquidBase> & {
    className?: string;
  }
>(({ className, ...props }, ref) => (
  <LiquidBase ref={ref} className={cn("", className)} {...props} />
));
(
  Liquid as unknown as {
    displayName?: string;
  }
).displayName = LiquidBase.displayName ?? "Liquid";

export type LiquidItemProps = BaseLiquidItemProps & {
  className?: string;
};

// LiquidItem is a plain function component in the library — no ref forwarding.
export function LiquidItem({ className, ...props }: LiquidItemProps) {
  return <LiquidBase.Item className={cn("", className)} {...props} />;
}
(
  LiquidItem as unknown as {
    displayName?: string;
  }
).displayName = "LiquidItem";
