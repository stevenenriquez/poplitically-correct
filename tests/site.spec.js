import { test, expect } from "@playwright/test";
import { modules, themes } from "../src/lib/model.js";
import episodes from "../src/data/episodes.json" with { type: "json" };
test("search and open episode with show notes", async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector("astro-island:not([ssr])");
  await page.getByRole("searchbox").fill(episodes[6].title);
  await page.locator("article strong").first().click();
  await expect(page.locator("h1")).toHaveText(episodes[6].title);
  await expect(page.locator(".detail p")).toContainText(
    episodes[6].notes.slice(0, 28),
  );
});
test("themes fit both previews and edits persist only locally", async ({
  page,
}, info) => {
  await page.goto("/dashboard/");
  await page.getByRole("button", { name: /^Design/ }).click();
  for (const mode of ["Desktop", "Phone"]) {
    await page.getByText(mode, { exact: true }).click();
    for (const [k, [title]] of Object.entries(themes)) {
      await page.locator(".swatches button").filter({ hasText: title }).click();
      await expect(page.locator(".pc." + k)).toBeVisible();
      if (k === "original") {
        await expect(page.locator(".paper")).toHaveCSS(
          "background-color",
          "rgb(34, 114, 255)",
        );
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: info.outputPath("original-" + mode + ".png"),
        });
      }
      expect(
        await page
          .locator(".edFrame")
          .evaluate((f) => f.scrollWidth - f.clientWidth),
      ).toBeLessThan(2);
      expect(
        await page
          .locator("h1")
          .evaluate(
            (h) => h.clientHeight / parseFloat(getComputedStyle(h).lineHeight),
          ),
        title + mode,
      ).toBeLessThan(2.1);
    }
  }
  await page.getByRole("button", { name: /Dashboard/ }).click();
  await page.getByRole("button", { name: /^Homepage/ }).click();
  await page.getByRole("button", { name: /^Show intro/ }).click();
  await page.getByLabel("Description").fill("Preview updated");
  await expect(page.locator(".splash p")).toHaveText("Preview updated");
  await page.getByRole("button", { name: /Homepage/ }).click();
  await page.getByRole("button", { name: /Add section/ }).click();
  await page.getByRole("button", { name: "Announcement", exact: true }).click();
  await page.getByLabel("Message").fill("Tour dates");
  await page.getByText("Save demo").click();
  await expect(page.getByRole("status")).toContainText("Saved");
  await page.goto("/");
  await expect(page.locator(".notice")).toHaveText("Tour dates");
  await expect(page.locator(".splash p")).toHaveText("Preview updated");
});
test("add every section and reorder, hide and undo", async ({ page }) => {
  await page.goto("/editor/");
  for (const [type, [label]] of Object.entries(modules)) {
    await page.getByText("Add section").click();
    await page.getByRole("button", { name: label, exact: true }).click();
    await expect(page.locator(".edPanel h2")).toHaveText(label);
    await page.getByRole("button", { name: /Homepage/ }).click();
  }
  await page.locator(".mod").first().getByTitle("Move down").click();
  await expect(page.locator(".mod").nth(1)).toContainText("Announcement");
  await page.locator(".mod").nth(1).getByTitle("Hide section").click();
  await expect(page.locator(".notice")).toHaveCount(0);
  await page.getByTitle("Undo").click();
  await expect(page.locator(".notice")).toHaveCount(1);
});
test("mobile editing and newsletter guard", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/editor/");
  await page
    .locator(".mod")
    .filter({ hasText: "Newsletter" })
    .getByTitle("Show section")
    .click();
  await page.getByText("Save demo").click();
  await expect(page.getByRole("status")).toContainText("needs a full link");
  await expect(page.locator(".edPanel h2")).toHaveText("Newsletter");
  await page.getByLabel("Signup link").fill("https://example.org");
  await expect(page.locator(".pipWindow .newsletter a")).toHaveAttribute(
    "href",
    "https://example.org",
  );
});
test("replace a portrait and change its position", async ({ page }) => {
  await page.goto("/editor/");
  await page.getByRole("button", { name: /^Host profile/ }).click();
  await page
    .locator("input[type=file]")
    .setInputFiles("public/assets/cover.jpg");
  await expect(page.locator(".host img")).toHaveAttribute("src", /^data:image/);
  await page.getByLabel("Place image on the right").check();
  await expect(page.locator(".host .copy")).toHaveCSS(
    "flex-direction",
    "row-reverse",
  );
  await page.getByText("Save demo").click();
  await expect(page.getByRole("status")).toContainText("Saved");
});
test("privacy page, footer links and legacy redirect share saved theme", async ({
  page,
}) => {
  for (const [key, [title]] of Object.entries(themes)) {
    await page.goto("/dashboard/");
    await page.getByRole("button", { name: /^Design/ }).click();
    await page.locator(".swatches button").filter({ hasText: title }).click();
    await page.getByText("Save demo").click();
    await expect(page.getByRole("status")).toContainText("Saved");
    await page.goto("/");
    await page.locator('footer a[href="/privacy/"]').click();
    await expect(page.locator(".pc." + key + " .policy")).toBeVisible();
    await expect(page.locator(".policy .contact a")).toHaveAttribute(
      "href",
      /instagram/,
    );
  }
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/privacy-notice.html");
  await expect(page).toHaveURL(/\/privacy\/$/);
  await expect(page.locator(".policy")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
