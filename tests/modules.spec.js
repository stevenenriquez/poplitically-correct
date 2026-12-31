import { test, expect } from "@playwright/test";
import { catalog } from "../src/lib/catalog.js";
import { themes } from "../src/lib/model.js";
import episodes from "../src/data/episodes.json" with { type: "json" };
const demo = {
  videos: { name: "Studio clip", url: "https://youtu.be/abcdefghijk" },
  reviews: { body: "A listener review", name: "Reviewer", rating: "5" },
  resources: {
    name: "Article",
    url: "https://example.org",
    episode: episodes[0].id,
  },
  contact: { name: "Booking", email: "booking@example.org" },
  merch: { name: "Shirt", price: "$12", url: "https://example.org/store" },
  support: { name: "Join", url: "https://example.org/join" },
};
async function add(page, type) {
  await page.getByText("Add section", { exact: true }).click();
  const label = catalog[type].name;
  await page.getByLabel("Find a section").fill(label);
  await page.getByRole("button", { name: label, exact: true }).click();
}
test("all optional modules save together and fit every theme", async ({
  page,
}, info) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/editor/");
  for (const [type, spec] of Object.entries(catalog)) {
    await add(page, type);
    for (const [key, value] of Object.entries(demo[type] || {})) {
      if (key === "rating") {
        await page
          .locator(".edEntries")
          .getByRole("button", { name: `${value} stars`, exact: true })
          .click();
        continue;
      }
      const control = page
        .locator(".edEntries")
        .getByRole(key === "episode" ? "combobox" : "textbox", {
          name: spec.fields[key] + (spec.required.includes(key) ? " *" : ""),
          exact: true,
        });
      if (key === "episode") await control.selectOption(value);
      else await control.fill(value);
    }
    await page.getByRole("button", { name: /Homepage/ }).click();
  }
  await page.getByText("Save demo").click();
  await expect(page.getByRole("status")).toContainText("Saved");
  for (const [theme, [title]] of Object.entries(themes)) {
    await page.goto("/dashboard/");
    await page.getByRole("button", { name: /^Design/ }).click();
    await page.locator(".swatches button").filter({ hasText: title }).click();
    await page.getByText("Save demo").click();
    await expect(page.getByRole("status")).toContainText("Saved");
    await page.goto("/");
    await expect(page.locator("." + theme + " .extra")).toHaveCount(14);
    await page.evaluate(() => document.fonts.ready);
    if (theme === "press")
      await page
        .locator(".starter")
        .screenshot({ path: info.outputPath("starter.png") });
    await page.setViewportSize({ width: 360, height: 800 });
    expect(
      await page.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(360);
    await page.setViewportSize({ width: 1280, height: 800 });
  }
  await expect(page.locator(".contact a")).toHaveAttribute(
    "href",
    "mailto:booking@example.org",
  );
  await expect(page.locator(".merch a")).toHaveAttribute(
    "href",
    demo.merch.url,
  );
  await expect(page.locator(".support a")).toHaveAttribute(
    "href",
    demo.support.url,
  );
  await expect(page.locator(".reviews .stars")).toHaveText("★★★★★");
  await expect(page.locator(".directory .extraLink")).toHaveCount(3);
  await expect(page.locator(".resources a").last()).toHaveAttribute(
    "href",
    "/episodes/" + episodes[0].id + "/",
  );
  await expect(page.locator(".pressKit a[download]")).toHaveCount(2);
  await page.locator(".faq summary").click();
  await expect(page.locator(".faq details p")).toBeVisible();
  await page.locator(".photos .enlarge").first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".videos iframe")).toHaveCount(0);
  await page.route("https://www.youtube-nocookie.com/**", (route) =>
    route.fulfill({ body: "test" }),
  );
  await page.locator(".videos button").click();
  await expect(page.locator(".videos iframe")).toHaveAttribute(
    "src",
    "https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=1",
  );
  expect(errors).toEqual([]);
});
test("reorder and remove picks, guard invalid video links", async ({
  page,
}) => {
  await page.goto("/editor/");
  await add(page, "starter");
  const first = await page.locator(".starter h3").first().innerText();
  await page.getByTitle("Move entry down").first().click();
  await expect(page.locator(".starter h3").nth(1)).toHaveText(first);
  await page.getByText("Add pick", { exact: true }).click();
  await page.locator(".edEntry select").selectOption(episodes[0].id);
  await expect(page.locator(".starter h3").last()).toHaveText(
    episodes[0].title,
  );
  page.once("dialog", (d) => d.accept());
  await page.getByText("Remove pick", { exact: true }).click();
  await expect(page.locator(".starter h3")).toHaveCount(3);
  await page.getByRole("button", { name: /Homepage/ }).click();
  await add(page, "videos");
  await page.getByLabel("Video title").fill("Test");
  await page
    .getByLabel("YouTube URL")
    .fill("https://example.org/watch?v=abcdefghijk");
  await page.getByText("Save demo").click();
  await expect(page.getByRole("status")).toContainText("Use a YouTube");
  await expect(page.locator("iframe")).toHaveCount(0);
});
