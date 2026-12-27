import * as React from "react";
import { DirectionProvider as DirectionPrimitive, useDirection } from "radix-ui/direction";

type Direction = "ltr" | "rtl";

interface DirectionProviderProps {
  dir?: Direction;
  children?: React.ReactNode;
}

/** Tells Radix primitives which way the page reads. They ignore the DOM dir attribute. */
function DirectionProvider({ dir = "rtl", children }: DirectionProviderProps) {
  return <DirectionPrimitive dir={dir}>{children}</DirectionPrimitive>;
}

export { DirectionProvider, useDirection, type Direction, type DirectionProviderProps };
