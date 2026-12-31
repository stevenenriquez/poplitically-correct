import snapshot from "../data/episodes.json";
export const feedUrl = "https://anchor.fm/s/1004fde1c/podcast/rss";
export function episodeList(doc) {
  const additions =
    doc?.imports?.filter((e) => !snapshot.some((v) => v.id === e.id)) || [];
  return additions.length
    ? [...additions, ...snapshot].sort((a, b) => b.date.localeCompare(a.date))
    : snapshot;
}
// Manual sync stages only missing episodes. The next scheduled build takes
// precedence over a staged entry with the same RSS GUID.
export async function checkFeed(doc) {
  const r = await fetch(feedUrl, {
    cache: "no-store",
    credentials: "omit",
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw Error("Feed unavailable");
  const xml = new DOMParser().parseFromString(
    await r.text(),
    "application/xml",
  );
  const items = Array.from(xml.querySelectorAll("channel > item"));
  if (
    xml.querySelector("parsererror") ||
    !items.length ||
    xml.querySelector("channel > title")?.textContent.trim() !==
      "Poplitically Correct"
  )
    throw Error("Unexpected feed");
  const have = new Set(snapshot.map((e) => e.id));
  const imports = (doc.imports || []).filter((e) => !have.has(e.id));
  for (const e of imports) have.add(e.id);
  for (const item of items) {
    const get = (name) =>
      item.getElementsByTagName(name)[0]?.textContent.trim() || "";
    const id = get("guid");
    if (have.has(id)) continue;
    const audio = item.querySelector("enclosure")?.getAttribute("url");
    const duration = get("itunes:duration")
      .split(":")
      .reduce((n, v) => n * 60 + Number(v), 0);
    if (
      !/^[-\w]+$/.test(id) ||
      !get("title") ||
      !/^https:\/\//.test(audio) ||
      !duration
    )
      throw Error("Incomplete episode");
    have.add(id);
    const template = document.createElement("template");
    template.innerHTML = get("description").replace(/<\/p>|<br\s*\/?>/gi, "\n");
    imports.push({
      _key: id,
      _type: "rssEpisode",
      id,
      title: get("title"),
      audio,
      date: new Date(get("pubDate")).toISOString().slice(0, 10),
      notes: template.content.textContent.trim(),
      duration,
      explicit: ["yes", "true"].includes(get("itunes:explicit")),
    });
  }
  return imports;
}
