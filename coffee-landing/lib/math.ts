export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Normalised position of v between a and b, clamped to 0–1. */
export const seg = (v: number, a: number, b: number) => clamp(((v || 0) - a) / (b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
