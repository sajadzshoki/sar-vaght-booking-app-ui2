import { clsx, type ClassValue } from "clsx";

/** Joins class names. Components are written so classes never need conflict resolution. */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}
