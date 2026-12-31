import { initial, modules, themes } from "./model.js";

// Keep this order stable. A design code contains just the theme and one letter
// per row. It never includes content, assets, credentials or draft data.
export const groups = {
  Essentials: [
    "header",
    "hero",
    "feature",
    "episodes",
    "about",
    "host",
    "newsletter",
    "footer",
  ],
  Listening: [
    "player",
    "episodePage",
    "watchPage",
    "starter",
    "collection",
    "videos",
  ],
  "People & stories": [
    "guest",
    "directory",
    "story",
    "quotes",
    "resources",
    "photos",
  ],
  Community: ["announcement", "event", "reviews", "faq", "contact"],
  "Business & press": ["sponsor", "merch", "support", "stats", "pressKit"],
};
export const parts = Object.values(groups).flat();
const names = {
  header: "Header",
  footer: "Footer",
  player: "Audio player",
  episodePage: "Episode page",
  watchPage: "Watch page",
};
export const partTitle = (key) => names[key] || modules[key][0];
export const designs = {
  header: ["Classic", "Masthead", "Floating bar"],
  hero: ["Split cover", "Center stage", "Record shop"],
  feature: ["Sound wave", "Listening card", "Big type"],
  episodes: ["Full list", "Cover grid", "Compact index"],
  about: ["Editorial", "Pull quote", "Two columns"],
  host: ["Portrait", "Round badge", "Profile card"],
  newsletter: ["Full stripe", "Invitation", "Inline signup"],
  footer: ["Simple row", "Signature", "Directory"],
  player: ["Float", "Signal", "Vinyl"],
  episodePage: ["Reading column", "Cover story", "Centered"],
  watchPage: ["Video grid", "Premiere", "Screening list"],
  starter: ["Listening cards", "Numbered list", "Opening act"],
  collection: ["Playlist", "Record crates", "Side by side"],
  videos: ["Grid", "Featured video", "Cinema"],
  guest: ["Interview", "Guest pass", "Split panel"],
  directory: ["Profile cards", "Guest list", "Portrait wall"],
  story: ["Feature", "Postcard", "Notebook"],
  quotes: ["Spotlight", "Quotation cards", "In the margin"],
  resources: ["Link cards", "Reading list", "Index"],
  photos: ["Gallery", "Contact sheet", "Polaroids"],
  announcement: ["Notice", "News flash", "Inset banner"],
  event: ["Listing", "Ticket", "Marquee"],
  reviews: ["Review cards", "Letters", "Wall of praise"],
  faq: ["Accordion", "Two columns", "Help desk"],
  contact: ["Cards", "Directory", "Contact panel"],
  sponsor: ["Partnership", "Sponsor badge", "Billboard"],
  merch: ["Storefront", "Catalog", "Showcase"],
  support: ["Ways to help", "Action list", "Membership"],
  stats: ["Scorecards", "Counter strip", "By the numbers"],
  pressKit: ["Download cards", "File list", "Media desk"],
};
export const designKey = "poplitically.designs.v1";
export const letters = ["A", "B", "C"];
export const choice = (doc, type) =>
  letters.includes(doc.appearance?.variants?.[type])
    ? doc.appearance.variants[type]
    : initial.appearance.variants[type] ?? "A";
export const layoutOf = (doc, s) =>
  letters.includes(s.variant) ? s.variant : choice(doc, s._type);
export const designName = (type, letter) =>
  designs[type][letters.indexOf(letter)];
export const picksFor = (doc) => ({
  theme: doc.theme,
  variants: Object.fromEntries(parts.map((type) => [type, choice(doc, type)])),
});
export const encodePicks = ({ theme, variants }) =>
  "PC1-" + theme + "-" + parts.map((type) => variants[type]).join("");
export function decodePicks(value) {
  const match =
    typeof value === "string" && value.trim().match(/^PC1-([a-z]+)-([ABC]+)$/);
  if (
    !match ||
    !Object.hasOwn(themes, match[1]) ||
    match[2].length !== parts.length
  )
    return null;
  return {
    theme: match[1],
    variants: Object.fromEntries(parts.map((type, i) => [type, match[2][i]])),
  };
}
export function designPatch(doc, picks) {
  return {
    theme: picks.theme,
    appearance: {
      ...doc.appearance,
      _type: "appearanceOptions",
      variants: { _type: "moduleStyles", ...picks.variants },
    },
  };
}
export function readPicks() {
  try {
    return decodePicks(localStorage.getItem(designKey));
  } catch {
    return null;
  }
}
