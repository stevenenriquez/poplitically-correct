const palette = {
  press: ["#faf8f0", "#10132d", "#195bfa", "#ffdc44", "oswald"],
  original: ["#2272ff", "#fcfff0", "#0c1147", "#9cff00", "oswald"],
  night: ["#151328", "#fcf3fd", "#d3ff5c", "#fb9ff2", "sans"],
  journal: ["#fff0dd", "#431b23", "#bd3627", "#f9bc79", "serif"],
};
export const fonts = { oswald: "Oswald", sans: "DM Sans", serif: "Fraunces" };
export function design(doc) {
  const [paper, ink, primary, accent, heading] =
    palette[doc.theme] || palette.press;
  const custom = doc.appearance?.styles?.find((s) => s._key === doc.theme);
  const base = {
    paper,
    ink,
    primary,
    accent,
    heading,
    body: "sans",
    shape: "pill",
    spacing: "standard",
  };
  return { ...base, ...custom };
}
function brightness(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((v) => parseInt(v, 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const x = brightness(a) + 0.05,
    y = brightness(b) + 0.05;
  return Math.max(x / y, y / x);
}
const textColor = (hex) =>
  contrast(hex, "#ffffff") >= 4.5 ? "#ffffff" : "#10132d";
export function styling(doc) {
  const custom = doc.appearance?.styles?.find((s) => s._key === doc.theme);
  if (!custom) return;
  const d = design(doc),
    original = doc.theme === "original";
  const style = {};
  for (const k of ["paper", "ink", "accent", "primary"]) {
    if (!/^#[0-9a-f]{6}$/i.test(custom[k])) continue;
    style[k === "primary" ? (original ? "--inverse" : "--blue") : "--" + k] =
      d[k];
    if (k === "primary" && !original) style["--inverse"] = textColor(d.primary);
    if (k === "accent") style["--seal-text"] = textColor(d.accent);
  }
  if (fonts[custom.heading])
    style["--display"] = '"' + fonts[custom.heading] + ' Variable", sans-serif';
  if (fonts[custom.body])
    style.fontFamily = '"' + fonts[custom.body] + ' Variable", sans-serif';
  return style;
}
