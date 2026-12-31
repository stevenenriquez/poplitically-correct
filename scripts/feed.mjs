import { addPlatforms } from "./platforms.mjs";
import { enrich } from "./spotify.mjs";
import { XMLParser } from "fast-xml-parser";
import { convert } from "html-to-text";
import { readFile, writeFile } from "node:fs/promises";
const response = await fetch("https://anchor.fm/s/1004fde1c/podcast/rss", {
  signal: AbortSignal.timeout(20000),
});
if (!response.ok) throw Error(response.statusText);
const items = new XMLParser({
  ignoreAttributes: false,
  parseTagValue: false,
}).parse(await response.text()).rss.channel.item;
const episodes = [items]
  .flat()
  .map((item) => {
    const id = item.guid?.["#text"] || item.guid;
    const audio = item.enclosure["@_url"];
    if (!/^https:\/\//.test(audio) || !/^[-\w]+$/.test(id) || !item.title)
      throw Error("Invalid episode");
    const duration = item["itunes:duration"]
      .split(":")
      .reduce((sum, n) => sum * 60 + Number(n), 0);
    return {
      id,
      title: item.title,
      date: new Date(item.pubDate).toISOString().slice(0, 10),
      duration,
      audio,
      explicit: ["true", "yes"].includes(
        String(item["itunes:explicit"]).toLowerCase(),
      ),
      slug: item.link?.split("/").pop(),
      notes: convert(item.description, {
        wordwrap: false,
        selectors: [{ selector: "img", format: "skip" }],
      }),
    };
  })
  .sort((a, b) => b.date.localeCompare(a.date));
if (
  !episodes.length ||
  new Set(episodes.map((e) => e.id)).size !== episodes.length
)
  throw Error("Check feed");
const previous = JSON.parse(await readFile("src/data/episodes.json", "utf8"));
await Promise.all([
  enrich(episodes, previous),
  addPlatforms(episodes, previous),
]);
await writeFile(
  "src/data/episodes.json",
  JSON.stringify(episodes, null, 2) + "\n",
);
console.log("Imported", episodes.length, "episodes");
