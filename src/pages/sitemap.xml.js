import episodes from "../data/episodes.json";
export function GET({ site }) {
  const paths = [
    "/",
    "/privacy/",
    "/watch/",
    ...episodes.map((e) => "/episodes/" + encodeURIComponent(e.id) + "/"),
  ];
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      paths
        .map((p) => "<url><loc>" + new URL(p, site).href + "</loc></url>")
        .join("") +
      "</urlset>",
    { headers: { "Content-Type": "application/xml" } },
  );
}
