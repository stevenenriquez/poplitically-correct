import { episodeList } from "./feed";

export const path = (e) =>
  e._type === "rssEpisode"
    ? "/?listen=" + encodeURIComponent(e.id)
    : "/episodes/" + e.id + "/";
export const find = (id, doc) => episodeList(doc).find((e) => e.id === id);
export const season = (e) => e.title.match(/^S(\d+)E/)?.[1];
export const time = (n) =>
  [Math.floor(n / 3600), Math.floor(n / 60) % 60, Math.floor(n % 60)]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
export const date = (e) =>
  new Date(e.date + "T12:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
export const extraFor = (doc, e) =>
  doc.enhancements?.find((x) => x.episode === e.id) || {};
const categories = {
  Music: /music|benito|beyonc|playlist|pop diva|latina fest|cowboy carter/i,
  "Film & TV": /film|television|housewives|sinners|award show|reality tv/i,
  Technology: /tech|algorithm|social media|creator economy/i,
  Education: /teacher|classroom|education/i,
  Politics: /election|trump|political|government|voting|policy/i,
  Culture: /culture|poplitics|celebrity/i,
};
export function topics(doc, e) {
  const custom = extraFor(doc, e).topics;
  return custom?.trim()
    ? [
        ...new Set(
          custom
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
        ),
      ]
    : Object.keys(categories).filter((k) =>
        categories[k].test(e.title + " " + e.notes),
      );
}
export function related(doc, e) {
  const ids = extraFor(doc, e).related || [];
  if (ids.length) return ids.map((id) => find(id, doc)).filter(Boolean);
  const tags = topics(doc, e);
  return episodeList(doc)
    .filter((other) => other !== e)
    .map((other) => ({
      other,
      score: topics(doc, other).filter((t) => tags.includes(t)).length,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.other);
}
export function chapters(text = "") {
  return text
    .split("\n")
    .filter((s) => s.trim())
    .map((line) => {
      const match = line.trim().match(/^((?:\d+:)?\d{1,3}:[0-5]\d)\s+(.+)$/);
      if (!match) return null;
      const parts = match[1].split(":").map(Number);
      if (parts.length === 3 && parts[1] > 59) return null;
      return {
        start: parts.reduce((sum, x) => sum * 60 + x, 0),
        title: match[2],
      };
    });
}
export function sources(text = "") {
  return text
    .split("\n")
    .filter((s) => s.trim())
    .map((line) => {
      const [name, url] = line.split("|").map((v) => v.trim());
      return { name, url };
    });
}

export function episodeTitle(doc, e) {
  return doc.podcast?.numbers === false
    ? e.title.replace(/^S\d+E\d+:\s*/i, "")
    : e.title;
}
