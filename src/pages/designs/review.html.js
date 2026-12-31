import { readFile } from "node:fs/promises";

// Keep the portable bundle out of the initial gallery page load.
export async function GET() {
  return new Response(await readFile("docs/design-library.html"), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
