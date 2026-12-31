import { convert } from "html-to-text";

const heart =
  "https://www.iheart.com/podcast/269-poplitically-correct-270232090/";
async function read(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw Error("HTTP " + res.status);
  return res;
}

async function appleLinks(episodes) {
  const response = await read(
    "https://itunes.apple.com/lookup?id=1802255381&entity=podcastEpisode&limit=200",
  );
  const { results } = await response.json();
  for (const row of results) {
    if (
      row.collectionId !== 1802255381 ||
      !row.episodeGuid ||
      !Number.isSafeInteger(row.trackId)
    )
      continue;
    const episode = episodes.find((e) => e.id === row.episodeGuid);
    if (episode) episode.appleId = String(row.trackId);
  }
}

async function heartLinks(episodes) {
  const html = await (await read(heart)).text();
  // The public listing only shows recent episodes. Keep earlier matches.
  for (const [, slug, label] of html.matchAll(
    /href="\/podcast\/269-poplitically-correct-270232090\/episode\/([a-z0-9-]+-\d+)\/"[^>]*>([^<]+)<\/a>/g,
  )) {
    const title = convert(label, { wordwrap: false }).trim();
    const matches = episodes.filter((e) => e.title === title);
    if (matches.length === 1) matches[0].heartSlug = slug;
  }
}
export async function addPlatforms(episodes, previous) {
  for (const e of episodes) {
    const old = previous.find((v) => v.id === e.id);
    e.appleId = old?.appleId;
    e.heartSlug = old?.heartSlug;
  }
  await Promise.all(
    [appleLinks, heartLinks].map((fn) =>
      fn(episodes).catch((err) => console.warn(fn.name, err.message)),
    ),
  );
  console.log(
    episodes.filter((e) => e.appleId).length,
    "Apple Podcasts matches,",
    episodes.filter((e) => e.heartSlug).length,
    "iHeart matches",
  );
}
