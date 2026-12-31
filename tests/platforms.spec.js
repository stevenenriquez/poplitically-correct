import { test, expect } from "@playwright/test";
import episodes from "../src/data/episodes.json" with { type: "json" };
import { initial, storageKey } from "../src/lib/model.js";
test("Listen on opens the matching episode in a new tab from the archive and detail page", async ({
  page,
  context,
}) => {
  const e = episodes.find((e) => e.spotify?.id && e.appleId && e.heartSlug);
  await page.goto("/");
  await page.waitForSelector("astro-island:not([ssr])");
  await page.getByRole("searchbox").fill(e.title);
  const trigger = page
    .getByRole("button", { name: /Listen on a platform/ })
    .first();
  const dialog = page.getByRole("dialog");
  await trigger.click();
  await expect(dialog).toContainText(e.title);
  await expect(dialog.getByRole("link")).toHaveCount(3);
  await expect(dialog.getByText("Apple Podcasts")).toHaveAttribute(
    "href",
    initial.links.apple + "?i=" + e.appleId,
  );
  await expect(dialog.getByText("iHeartRadio")).toHaveAttribute(
    "href",
    initial.links.heart + "/episode/" + e.heartSlug + "/",
  );
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await page.locator("article strong").first().click();
  await page.locator(".episode .controls .listenOn").click();
  const url = "https://open.spotify.com/episode/" + e.spotify.id;
  await context.route(url, (r) => r.fulfill({ body: "Spotify" }));
  const popup = page.waitForEvent("popup");
  await dialog.getByText("Spotify").click();
  await expect(await popup).toHaveURL(url);
  await expect(dialog).not.toBeVisible();
  await expect(page.locator("h1")).toHaveText(e.title);
});
test("Phone picker labels a show fallback and respects disabled platforms", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.addInitScript(
    ([key, doc]) => localStorage.setItem(key, JSON.stringify(doc)),
    [
      storageKey,
      {
        ...initial,
        links: {
          ...initial.links,
          apple: "",
          heart: "https://www.iheart.com/custom/",
        },
      },
    ],
  );
  await page.goto("/");
  await page.waitForSelector("astro-island:not([ssr])");
  await page.locator("article .listenOn").first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("link")).toHaveCount(2);
  await expect(dialog.locator(".service-heart")).toHaveCSS("width", "11px");
  await expect(dialog.getByText("iHeartRadio")).toContainText("Show page");
  await expect(dialog.getByText("iHeartRadio")).toHaveAttribute(
    "href",
    "https://www.iheart.com/custom/",
  );
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await dialog.getByRole("button").click();
  await expect(dialog).not.toBeVisible();
});
