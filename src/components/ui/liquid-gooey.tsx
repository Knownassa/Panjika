// liquid-gooey's install disagrees with this project's no-`import` React.js lint policy
// for value imports, but the library needs it. Keep the wrapper as thin as possible.
import * as React from "react";
import {
  Liquid as LiquidBase,
  type LiquidItemProps as BaseLiquidItemProps,
  type GooeyProps as BaseLiquidProps,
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
(Liquid as unknown as {
  displayName?: string;
}).displayName = LiquidBase.displayName ?? "Liquid";

export type LiquidItemProps = BaseLiquidItemProps & {
  className?: string;
};

export const LiquidItem = React.forwardRef<
  React.ElementRef<typeof LiquidBase.Item>,
  BaseLiquidItemProps & {
    className?: string;
  }
>(({ className, ...props }, ref) => (
  <LiquidBase.Item ref={ref} className={cn("", className)} {...props} />
));
(LiquidItem as unknown as {
  displayName?: string;
}).displayName =
  (LiquidBase.Item as unknown as {
    displayName?: string;
  }).displayName ?? "LiquidItem";
