"use client";

import { BorderBeam, type BorderBeamProps } from "border-beam";

/** Halo lumineux qui parcourt la bordure (border-beam, libraries.dev). */
export function Halo({ theme = "dark", ...props }: BorderBeamProps) {
  return <BorderBeam theme={theme} {...props} />;
}
