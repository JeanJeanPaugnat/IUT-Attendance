"use client";

import { ThinkingOrb, type ThinkingOrbProps } from "thinking-orbs";

/** Orbe de points animée (thinking-orbs, libraries.dev) : chargements et attentes. */
export function Orbe({ theme = "dark", ...props }: ThinkingOrbProps) {
  return <ThinkingOrb theme={theme} {...props} />;
}
