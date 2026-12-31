import { linkFor, supportedVideo } from "../lib/catalog";
import { chapters, sources, find } from "../lib/library";

export function managementIssue(doc) {
  const pages = doc.pages || [];
  for (const p of pages) {
    if (
      !p.title.trim() ||
      !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug) ||
      pages.some((other) => other !== p && other.slug === p.slug)
    )
      return {
        message: "Each page needs a title and a unique lowercase web address.",
        page: "pages",
      };
  }
  for (const row of doc.menu || []) {
    if (!row.label.trim() || (row.target === "external" && !linkFor(row.url)))
      return {
        message: "Check the labels and links in Header menu.",
        page: "navigation",
      };
  }
  for (const x of doc.enhancements || []) {
    const e = find(x.episode, doc);
    if (!e) continue;
    const list = chapters(x.chapters);
    if (
      list.some(
        (c, i) =>
          !c ||
          c.start >= e.duration ||
          (i > 0 && c.start <= list[i - 1].start),
      )
    )
      return {
        message:
          e.title + " — Check chapter times (e.g. 00:00, increasing order).",
        page: "episodeEditor",
        episodeId: e.id,
      };
    if (x.video && !supportedVideo(x.video))
      return {
        message: e.title + " — Enter a valid Spotify episode or YouTube URL.",
        page: "episodeEditor",
        episodeId: e.id,
      };
    if (
      (x.sponsorUrl && !linkFor(x.sponsorUrl)) ||
      sources(x.resources).some(({ name, url }) => !name || !linkFor(url))
    )
      return {
        message: e.title + " — Check source and sponsor links.",
        page: "episodeEditor",
        episodeId: e.id,
      };
  }
}
