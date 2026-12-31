import { catalog, uid } from "./catalog.js";
export { uid };
export const themes = {
  press: ["The Press", "#faf7ef", "#131420", "#225fff"],
  original: ["Original Blue", "#2272ff", "#fcfff0", "#9cff00"],
  night: ["After Hours", "#151328", "#fcf3fd", "#d3ff5c"],
  journal: ["Sunday Edition", "#fff0dd", "#431b23", "#bd3627"],
};
export const links = {
  spotify: "Spotify",
  apple: "Apple Podcasts",
  heart: "iHeartRadio",
  instagram: "Instagram",
  youtube: "YouTube",
  tiktok: "TikTok",
};
const copy = { label: "Small label", title: "Heading", body: "Description" };
const action = { button: "Button text", url: "Link" };
export const modules = {
  hero: ["Show intro", { ...copy, image: "Cover art" }],
  feature: [
    "Episode spotlight",
    { label: "Small label", episode: "Episode" },
  ],
  episodes: [
    "Episode archive",
    { title: "Heading", count: "Episodes to show" },
  ],
  about: ["About the show", copy],
  host: ["Host profile", { ...copy, image: "Portrait", ...action }],
  guest: [
    "Guest spotlight",
    { ...copy, image: "Photo", episode: "Episode" },
  ],
  newsletter: [
    "Newsletter",
    { ...copy, button: "Button text", url: "Signup link" },
  ],
  announcement: [
    "Announcement",
    { title: "Message", ...action, expires: "Auto-hide date" },
  ],
  sponsor: ["Sponsor", { ...copy, image: "Logo", ...action }],
  event: [
    "Live event",
    { ...copy, when: "Date, time & location", ...action, expires: "Auto-hide date" },
  ],
  ...Object.fromEntries(
    Object.entries(catalog).map(([key, spec]) => [key, [spec.name, copy]]),
  ),
  story: ["Text & image", { ...copy, image: "Image", ...action }],
};
export const defaults = {
  hero: {
    title: "Poplitically\nCorrect",
    label: "A podcast by Zach Rosas",
    body: "The podcast where pop culture collides with politics through unfiltered commentary and sharp, quick-witted insights.",
    image: "/assets/cover.jpg",
  },
  feature: { label: "Latest episode" },
  episodes: { title: "Episodes", count: 4 },
  about: {
    label: "About the show",
    title: "Everything is political, even your favorite Netflix show.",
    body: "From breaking down the cultural impact of blockbuster hits to exposing the political undertones of reality TV, Poplitically Correct uncovers the deeper implications of the entertainment we consume.",
  },
  host: {
    label: "Meet your host",
    title: "Zach Rosas",
    image: "/assets/host.png",
    body: "MA, BSW, and unapologetic pop culture expert.",
    button: "Follow on Instagram",
    url: "https://www.instagram.com/poplitically.correct/",
  },
  guest: {
    label: "Guest spotlight",
    title: "Miss Ally Fowler",
    body: "A high school English teacher takes Zach inside the modern classroom.",
    episode: "ff3a55f5-b162-4461-ac14-eb3862434bf5",
  },
  newsletter: {
    label: "Newsletter",
    title: "Never miss an episode",
    body: "Join our newsletter for exclusive content and behind-the-scenes insights.",
    button: "Sign up",
  },
  announcement: { title: "New episodes are here!" },
  sponsor: { label: "Our partner", button: "Learn more" },
  event: { label: "Live event" },
  ...Object.fromEntries(
    Object.entries(catalog).map(([key, spec]) => [key, { title: spec.title }]),
  ),
  story: { title: "From the studio" },
};
export const initial = {
  theme: "press",
  appearance: {
    _type: "appearanceOptions",
    variants: {
      _type: "moduleStyles",
      header: "C",
      feature: "B",
      host: "B",
      footer: "C",
      player: "C",
      episodePage: "B",
      starter: "C",
      videos: "B",
      guest: "C",
      directory: "B",
      resources: "B",
      announcement: "B",
      event: "C",
      reviews: "C",
      stats: "B",
    },
  },
  links: {
    spotify: "https://open.spotify.com/show/4ZfhbHk1ieApEr151Q9MS0",
    apple:
      "https://podcasts.apple.com/us/podcast/poplitically-correct/id1802255381",
    heart: "https://www.iheart.com/podcast/269-poplitically-correct-270232090",
    instagram: defaults.host.url,
  },
  sections: ["hero", "feature", "episodes", "about", "host", "newsletter"].map(
    (type) => ({
      _key: type,
      _type: type,
      ...defaults[type],
      hidden: type === "newsletter",
    }),
  ),
};
export const storageKey = "poplitically.preview.v1";
export const safe = (url) =>
  /^https?:\/\/[^\s]+$/i.test(url || "") ? url : undefined;
export const imageSrc = (url) =>
  safe(url) ||
  (/^\/assets\/|^data:image\/(jpeg|png|webp);base64,/.test(url)
    ? url
    : undefined);
export const visible = (s) =>
  !s.hidden &&
  (!s.expires || s.expires > new Date().toLocaleDateString("sv-SE")) &&
  (s._type !== "newsletter" || safe(s.url));

export function duplicateSection(section) {
  const copy = structuredClone(section);
  function rekey(value) {
    if (!value || typeof value !== "object") return;
    if (value._key) value._key = uid("s");
    Object.values(value).forEach(rekey);
  }
  rekey(copy);
  return copy;
}
