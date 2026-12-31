import { test, expect } from "@playwright/test";
import episodes from "../src/data/episodes.json" with { type: "json" };
test("Watch lists Spotify videos, loads on demand and offers a direct fallback", async ({
  page,
}) => {
  const e = episodes.find((e) => e.spotify?.video && e.spotify.playable);
  await page.route("https://open.spotify.com/embed/**", (route) =>
    route.fulfill({ body: "test" }),
  );
  await page.goto("/watch/");
  await page.waitForSelector("astro-island:not([ssr])");
  await expect(page.locator(".movieCard")).toHaveCount(
    episodes.filter((e) => e.spotify?.video).length,
  );
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.locator(".movieCard").filter({ hasText: e.title }).click();
  await expect(page.locator("iframe")).toHaveAttribute(
    "src",
    "https://open.spotify.com/embed/episode/" + e.spotify.id + "/video",
  );
  await expect(page.getByText("Open on Spotify")).toHaveAttribute(
    "href",
    "https://open.spotify.com/episode/" + e.spotify.id,
  );
  await page.getByText("Back to audio").click();
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.getByText("Watch video").click();
  await expect(page.locator("iframe")).toHaveCount(1);
});
