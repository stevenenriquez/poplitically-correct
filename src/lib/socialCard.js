import { design, contrast } from "./design";

export const COVER_SIZE = 376;
export const COVER_RADIUS = 24;
export const COVER_X = 760;
export const COVER_Y = 98;

const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const textOn = (hex) =>
  contrast(hex, "#ffffff") >= 4.5 ? "#ffffff" : "#10132d";

const formatDate = (iso) => {
  const d = new Date(iso + "T12:00:00Z");
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      });
};

const formatDuration = (sec) => {
  const mins = Math.max(1, Math.round((sec || 0) / 60));
  return mins + " min";
};

export function socialCardSvg(episode, site, { embedCover = "" } = {}) {
  const d = design(site);
  const theme = site?.theme || "press";

  const bg = d.paper;
  const ink = d.ink;
  const primary = d.primary;
  const accent = d.accent;
  const badgeBg = accent;
  const badgeText = textOn(badgeBg);
  const barFill = theme === "original" ? accent : primary;
  const glowColor = theme === "night" ? accent : primary;
  const shadowColor = theme === "original" ? primary : ink;
  const headingFont =
    d.heading === "serif"
      ? 'Georgia, "Times New Roman", serif'
      : '"Helvetica Neue", Arial, sans-serif';
  const bodyFont = '"Helvetica Neue", Arial, sans-serif';

  const match = episode.title.match(/^S(\d+)E(\d+):\s*/i);
  const badge = match
    ? `SEASON ${match[1]}  ·  EPISODE ${match[2]}`
    : "NEW EPISODE";
  const badgeWidth = Math.max(176, badge.length * 11.4 + 34);
  const title = episode.title.slice(match?.[0].length || 0);

  const lines = [""];
  for (const word of title.split(/\s+/)) {
    const cur = lines.at(-1);
    if (cur && cur.length + word.length + 1 > 17) lines.push(word);
    else lines[lines.length - 1] = cur ? cur + " " + word : word;
  }
  const shown = lines.slice(0, 4);
  if (lines.length > 4) shown[3] = shown[3].replace(/[.,;:\-–—\s]*$/, "") + "…";

  const maxChars = Math.max(...shown.map((s) => s.length));
  const titleSize = Math.min(
    shown.length <= 2 ? 78 : shown.length === 3 ? 66 : 56,
    Math.floor(1120 / Math.max(10, maxChars)),
  );
  const lineHeight = Math.round(titleSize * 1.13);
  const titleBlockH = lineHeight * shown.length;
  const titleStartY = Math.round(306 - titleBlockH / 2 + titleSize * 0.82);

  const waveBars = Array.from({ length: 30 }, (_, i) => {
    const h =
      10 +
      Math.round(34 * Math.abs(Math.sin(i * 0.45 + 0.4) * Math.cos(i * 1.3)));
    const active = i < 12;
    return `<rect x="${64 + i * 13}" y="${480 - h / 2}" width="6" height="${h}" rx="3" fill="${active ? barFill : ink}" opacity="${active ? 1 : 0.22}"/>`;
  }).join("");

  const sealBars = [-16, -8, 0, 8, 16]
    .map((dx, i) => {
      const h = [14, 24, 32, 22, 12][i];
      return `<rect x="${COVER_X + 8 + dx - 2.5}" y="${COVER_Y + COVER_SIZE - 26 - h / 2}" width="5" height="${h}" rx="2.5" fill="${badgeText}"/>`;
    })
    .join("");

  const coverMarkup = embedCover
    ? `<clipPath id="coverClip"><rect x="${COVER_X}" y="${COVER_Y}" width="${COVER_SIZE}" height="${COVER_SIZE}" rx="${COVER_RADIUS}"/></clipPath>
  <image href="${escape(embedCover)}" x="${COVER_X}" y="${COVER_Y}" width="${COVER_SIZE}" height="${COVER_SIZE}" preserveAspectRatio="xMidYMid slice" clip-path="url(#coverClip)"/>`
    : "";

  const sealMarkup = `<circle cx="${COVER_X + 8}" cy="${COVER_Y + COVER_SIZE - 14}" r="48" fill="${badgeBg}" stroke="${shadowColor}" stroke-width="3"/>
  ${sealBars}
  <text x="${COVER_X + 8}" y="${COVER_Y + COVER_SIZE + 14}" text-anchor="middle" fill="${badgeText}" font-family='${bodyFont}' font-size="13" font-weight="900" letter-spacing="1.4">ON AIR</text>`;

  const bgSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  <defs>
    <radialGradient id="glow" cx="78%" cy="44%" r="48%">
      <stop offset="0%" stop-color="${glowColor}" stop-opacity="${theme === "night" ? "0.26" : "0.14"}"/>
      <stop offset="100%" stop-color="${bg}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="${bg}"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <rect width="1200" height="10" fill="${barFill}"/>

  <text x="64" y="88" fill="${ink}" font-family='${bodyFont}' font-size="22" font-weight="800" letter-spacing="2.4">POPLITICALLY CORRECT</text>
  <rect x="64" y="114" width="${badgeWidth}" height="38" rx="19" fill="${badgeBg}"/>
  <text x="${64 + badgeWidth / 2}" y="139" text-anchor="middle" fill="${badgeText}" font-family='${bodyFont}' font-size="16" font-weight="800" letter-spacing="2">${escape(badge)}</text>

  <g fill="${ink}" font-family='${headingFont}' font-weight="800">
    ${shown
      .map(
        (line, i) =>
          `<text x="64" y="${titleStartY + i * lineHeight}" font-size="${titleSize}" letter-spacing="${d.heading === "serif" ? "-1.5" : "-2"}">${escape(line)}</text>`,
      )
      .join("\n    ")}
  </g>

  ${waveBars}

  <rect x="${COVER_X + 12}" y="${COVER_Y + 12}" width="${COVER_SIZE}" height="${COVER_SIZE}" rx="${COVER_RADIUS}" fill="${shadowColor}" opacity="${theme === "night" ? "0.55" : "0.92"}"/>
  <rect x="${COVER_X - 2}" y="${COVER_Y - 2}" width="${COVER_SIZE + 4}" height="${COVER_SIZE + 4}" rx="${COVER_RADIUS + 2}" fill="${ink}" opacity="0.22"/>
  ${coverMarkup}
  ${embedCover ? sealMarkup : ""}

  <line x1="64" y1="534" x2="1136" y2="534" stroke="${ink}" stroke-opacity="0.22" stroke-width="2"/>
  <text x="64" y="582" fill="${ink}" font-family='${bodyFont}' font-size="24" font-weight="700">Hosted by Zach Rosas</text>
  <text x="1136" y="582" text-anchor="end" fill="${ink}" opacity="0.72" font-family='${bodyFont}' font-size="22" font-weight="600">${escape(formatDate(episode.date) + "  ·  " + formatDuration(episode.duration))}</text>
</svg>`;

  const sealSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  ${sealMarkup}
</svg>`;

  return { bgSvg, sealSvg };
}
