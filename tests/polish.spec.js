import { test, expect } from "@playwright/test";
import episodes from "../src/data/episodes.json" with { type: "json" };
import { initial, storageKey } from "../src/lib/model.js";
const button = (p, name) => p.getByRole("button", { name, exact: true });
async function ready(p, url) {
  await p.goto(url);
  await p.waitForSelector("astro-island:not([ssr])");
}
test("Design changes stay with each theme and site branding survives a reset", async ({
  page: p,
}) => {
  await ready(p, "/dashboard/");
  await p.getByRole("button", { name: /^Design/ }).click();
  await p
    .getByRole("group", { name: "Heading font" })
    .getByRole("button", { name: "Fraunces" })
    .click();
  await p
    .getByRole("group", { name: "Button shape" })
    .getByRole("button", { name: "Square" })
    .click();
  await p
    .getByRole("group", { name: "Section spacing" })
    .getByRole("button", { name: "Compact" })
    .click();
  await p.getByLabel("Background").fill("#ffeecc");
  await p.getByLabel("Footer text").fill("From the studio");
  await p
    .getByLabel("Tab icon")
    .setInputFiles("public/assets/PC Logo_Icon_RGB.png");
  await expect(p.locator(".brandPreview")).toBeVisible();
  await p.locator(".swatches button").filter({ hasText: "After Hours" }).click();
  await expect(p.locator(".paper")).toHaveCSS(
    "background-color",
    "rgb(21, 19, 40)",
  );
  await p.locator(".swatches button").filter({ hasText: "The Press" }).click();
  await expect(p.locator(".paper")).toHaveCSS(
    "background-color",
    "rgb(255, 238, 204)",
  );
  await expect(p.locator(".splash .pill")).toHaveCSS("border-radius", "0px");
  await expect(p.locator(".splash h1")).toHaveCSS("font-family", /Fraunces/);
  await button(p, "Reset The Press").click();
  await expect(p.locator(".paper")).toHaveCSS(
    "background-color",
    "rgb(250, 248, 240)",
  );
  await button(p, "Save demo").click();
  await expect(p.getByRole("status")).toContainText("Saved");
  await ready(p, "/privacy/");
  await expect(p.locator("footer strong")).toHaveText("From the studio");
  await expect(p.locator("link[rel=icon]")).toHaveAttribute(
    "href",
    /^data:image/,
  );
});
test("Mobile menu keyboard focus, reduced motion and 404 recovery", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 320, height: 740 });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await ready(p, "/not-a-page/");
  await expect(p.locator("h1")).toHaveText("Page not found");
  await expect(p.locator("main")).toHaveCSS("animation-name", "none");
  await button(p, "Menu").click();
  await expect(p.locator("nav a").first()).toBeFocused();
  await p.keyboard.press("Escape");
  await expect(button(p, "Menu")).toBeFocused();
  await p.getByText("Back to the show").click();
  await expect(p.locator(".splash")).toBeVisible();
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
test("Social previews and sitemap include every static episode", async ({
  request,
}) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const e of episodes) {
    const url = "/episodes/" + e.id + "/";
    expect(xml).toContain(url);
    const html = await (await request.get(url)).text();
    expect(html).toContain("/social/" + e.id + ".png");
    expect(html).toContain("PodcastEpisode");
    expect(
      (await request.get("/social/" + e.id + ".png")).headers()["content-type"],
    ).toContain("image/png");
  }
});
test("Published Sanity field metadata does not prevent another save or page duplication", async ({
  page: p,
}) => {
  await p.addInitScript(
    ([key, doc]) => localStorage.setItem(key, JSON.stringify(doc)),
    [
      storageKey,
      {
        ...initial,
        links: { ...initial.links, _type: "platformLinks" },
        podcast: null,
      },
    ],
  );
  await ready(p, "/dashboard/");
  await p.getByRole("button", { name: /^Pages & Menu/ }).click();
  await p.getByRole("button", { name: /New page/ }).click();
  await p.getByRole("button", { name: /Add section/ }).click();
  await button(p, "Press kit").click();
  await p.getByRole("button", { name: /New page/ }).click();
  await button(p, "Duplicate page").click();
  await expect(p.getByLabel("Page title")).toHaveValue("New page copy");
  await button(p, "Save demo").click();
  await expect(p.getByRole("status")).toContainText("Saved");
});
test("Accessibility scans for themes, editor, dashboard and other page types", async ({
  page: p,
}) => {
  test.setTimeout(55000);
  for (const path of [
    "/",
    "/editor/",
    "/dashboard/",
    "/watch/",
    "/privacy/",
    "/episodes/" + episodes[0].id + "/",
  ]) {
    await ready(p, path);
    await p.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    for (const theme of path === "/"
      ? ["press", "original", "night", "journal"]
      : [""]) {
      if (theme)
        await p.evaluate(
          ([key, doc]) => {
            localStorage.setItem(key, JSON.stringify(doc));
            window.dispatchEvent(new StorageEvent("storage", { key }));
          },
          [storageKey, { ...initial, theme }],
        );
      if (theme) await expect(p.locator(".pc." + theme)).toBeVisible();
      for (const width of [390, 1280]) {
        await p.setViewportSize({ width, height: 860 });
        if (path === "/editor/")
          await expect(
            p.locator('[aria-label="Website editor"]'),
          ).toHaveAttribute("role", width === 390 ? "main" : "region");
        if (width === 390 && !["/editor/", "/dashboard/"].includes(path))
          await expect(p.locator("header nav")).toBeHidden();
        await p.evaluate(() => document.fonts.ready);
        const violations = await p.evaluate(async () =>
          (
            await axe.run({ exclude: [[".pipScreen"]] })
          ).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        );
        expect.soft(violations, path + theme + width).toEqual([]);
        expect
          .soft(
            await p.evaluate(() => document.documentElement.scrollWidth),
            path + theme,
          )
          .toBeLessThanOrEqual(width);
      }
    }
  }
});

test("Episode settings and share metadata follow in-page navigation", async ({
  page: p,
}) => {
  await ready(p, "/dashboard/");
  await p.getByRole("button", { name: /^Show & Links/ }).click();
  for (const label of [
    "Show episode numbers",
    "Show explicit labels",
    "Enable favorites",
    "Remember listening progress",
    "Auto-match Spotify videos",
  ])
    await p.getByLabel(label).uncheck({ force: true });
  await button(p, "Save demo").click();
  await expect(p.getByRole("status")).toContainText("Saved");
  await ready(p, "/");
  await expect(p.locator("nav")).not.toContainText("Watch");
  await expect(p.locator(".archive")).not.toContainText("Explicit");
  await expect(p.locator(".archive .heart")).toHaveCount(0);
  await expect(p.locator(".archive .episodeCover b")).toHaveCount(0);
  await p.locator("article strong").first().click();
  await expect(p.locator("h1")).toHaveText(
    episodes[0].title.replace(/^S\d+E\d+: /, ""),
  );
  await expect(p.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    new RegExp(episodes[0].id),
  );
  await p.goBack();
  await expect(p.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    /cover.jpg/,
  );
});
