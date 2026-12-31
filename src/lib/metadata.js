import { visible } from "./model";
import { episodeTitle, path } from "./library";
export function metadata({
  base,
  site,
  episode,
  page,
  watch,
  privacy,
  missing,
}) {
  const name = "Poplitically Correct";
  const label = missing
    ? "Page not found"
    : page?.title ||
      (watch
        ? "Watch"
        : privacy
          ? site?.privacy?.title || "Privacy policy"
          : episode
            ? episodeTitle(site || {}, episode)
            : "");
  const title = label ? label + " • " + name : name;
  const description = (
    privacy
      ? site?.privacy?.intro ||
        "How Poplitically Correct handles information when you browse, listen or get in touch."
      : watch
        ? "Watch video episodes of Poplitically Correct with Zach Rosas."
        : episode?.notes ||
          page?.sections.find((s) => s.body && visible(s))?.body ||
          site?.sections.find((s) => s._type === "hero" && visible(s))?.body ||
          "The podcast where pop culture collides with politics. Hosted by Zach Rosas."
  )
    .replace(/\s+/g, " ")
    .slice(0, 160);
  const canonical = new URL(
    episode
      ? path(episode)
      : page
        ? "/?page=" + encodeURIComponent(page.slug)
        : privacy
          ? "/privacy/"
          : watch
            ? "/watch/"
            : missing
              ? "/404.html"
              : "/",
    base,
  ).href;
  const card = episode && episode._type !== "rssEpisode";
  const image = new URL(
    card ? "/social/" + episode.id + ".png" : "/assets/cover.jpg",
    base,
  ).href;
  const series = {
    "@type": "PodcastSeries",
    name,
    url: new URL("/", base).href,
    author: { "@type": "Person", name: "Zach Rosas" },
  };
  const schema =
    missing || privacy || watch || page
      ? null
      : {
          "@context": "https://schema.org",
          ...(episode
            ? {
                "@type": "PodcastEpisode",
                name: label,
                datePublished: episode.date,
                timeRequired: "PT" + episode.duration + "S",
                partOfSeries: series,
                associatedMedia: {
                  "@type": "AudioObject",
                  contentUrl: episode.audio,
                },
              }
            : series),
          url: canonical,
          description,
          image,
        };
  return {
    title,
    description,
    canonical,
    image,
    schema,
    card: card ? "summary_large_image" : "summary",
  };
}
