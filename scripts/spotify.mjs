// Best effort enrichment from the show's public listing and embed metadata.
// A missing or changed page must never break the RSS import or clear a prior match.
const show = "4ZfhbHk1ieApEr151Q9MS0";
async function html(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw Error("HTTP " + r.status);
  return r.text();
}
export async function enrich(episodes, previous) {
  const ids = new Map();
  for (const e of episodes) {
    const old = previous.find((o) => o.id === e.id);
    if (old?.spotify) e.spotify = old.spotify;
  }
  try {
    const listing = (
      await html("https://creators.spotify.com/pod/profile/zach1638")
    ).replaceAll("\\u002F", "/");
    for (const [, slug, id] of listing.matchAll(
      /"shareLinkPath":"\/zach1638\/episodes\/([^"]+)"[^{}]{0,500}?"spotifyUrl":"https:\/\/open\.spotify\.com\/episode\/([a-zA-Z0-9]{22})"/g,
    ))
      ids.set(slug, id);
  } catch (err) {
    console.warn("Spotify listing:", err.message);
  }
  for (const [i, e] of episodes.entries()) {
    const id = e.spotify?.id || ids.get(e.slug);
    delete e.slug;
    if (!id || (i >= 6 && e.spotify && !process.argv.includes("--all")))
      continue;
    try {
      const page = await html(
        "https://open.spotify.com/embed/episode/" + id + "?preferVideo=1",
      );
      const data = JSON.parse(
        page.match(/id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)[1],
      ).props.pageProps.state.data.entity;
      if (
        data.id !== id ||
        data.relatedEntityUri !== "spotify:show:" + show ||
        typeof data.hasVideo !== "boolean"
      )
        throw Error("Unrecognized episode");
      const poster = data.videoThumbnailImage?.find(
        (v) => v.maxWidth >= 640,
      )?.url;
      const next = {
        id,
        video: data.hasVideo,
        playable: data.isPlayable !== false,
      };
      if (
        data.hasVideo &&
        poster &&
        /^https:\/\/[\w-]+\.spotifycdn\.com\/image\/\w+$/.test(poster)
      )
        next.poster = e.spotify?.poster?.endsWith(new URL(poster).pathname)
          ? e.spotify.poster
          : poster;
      e.spotify = next;
    } catch (err) {
      console.warn("Spotify check skipped for " + e.title, err.message);
    }
  }
  console.log(
    episodes.filter((e) => e.spotify).length,
    "matched Spotify episodes,",
    episodes.filter((e) => e.spotify?.video).length,
    "videos",
  );
}
