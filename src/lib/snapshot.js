// One read per static build. Live updates are fetched independently on page load.
async function published() {
  const id = import.meta.env.PUBLIC_SANITY_PROJECT_ID;
  const dataset = import.meta.env.PUBLIC_SANITY_DATASET || "production";
  if (!id || !import.meta.env.PROD || process.env.SKIP_SANITY_SNAPSHOT === "1")
    return;
  const res = await fetch(
    "https://" +
      id +
      ".api.sanity.io/v2025-02-19/data/doc/" +
      dataset +
      "/website",
    { signal: AbortSignal.timeout(12000) },
  );
  if (!res.ok)
    throw Error(
      "Unable to build the published site. Check the Sanity project and public dataset.",
    );
  const doc = (await res.json()).documents?.[0];
  if (doc?.sections) return doc;
}
export const snapshot = published();
