export function GET({ site }) {
  return new Response(
    "User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: " +
      new URL("/sitemap.xml", site).href +
      "\n",
  );
}
