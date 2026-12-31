import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { test, expect } from "@playwright/test";
import { modules, initial, storageKey, themes } from "../src/lib/model.js";
import {
  parts,
  partTitle,
  designKey,
  encodePicks,
  decodePicks,
  picksFor,
} from "../src/lib/variants.js";

test("The approved Press design is the default for new and unstyled sites", () => {
  for (const doc of [initial, { theme: "press" }]) {
    expect(encodePicks(picksFor(doc))).toBe(
      "PC1-press-CABAABACCBACABCBAABABCCAAAAABA",
    );
  }
});

const ready = async (p, url = "/designs/") => {
  await p.goto(url);
  await p.waitForSelector("astro-island:not([ssr])");
  await p.evaluate(() => document.fonts.ready);
};
const button = (p, name) => p.getByRole("button", { name, exact: true });
const opt = (p, k, v) =>
  p.locator("#part-" + k + " [data-option=" + v + "] .dg-optionBar button");
test("Gallery provides three working choices for every module and site area", async ({
  page: p,
}) => {
  const errors = [];
  p.on("pageerror", (err) => errors.push(err.message));
  await ready(p);
  expect(parts).toEqual(expect.arrayContaining(Object.keys(modules)));
  await expect(p.locator(".dg-option")).toHaveCount(90);
  await expect(p.locator(".dg-option.chosen")).toHaveCount(30);
  await expect(p.locator(".emptyEntry")).toHaveCount(0);
  await expect(p.locator("iframe")).toHaveCount(0);
  await expect(p.locator("audio")).toHaveCount(1);
  await p.getByLabel("Find a module").fill("record shop");
  await button(p.locator(".dg-aside"), "Show intro A").click();
  await expect(p).toHaveURL(/#hero$/);
  await opt(p, "hero", "C").click();
  await opt(p, "header", "B").click();
  await opt(p, "stats", "C").click();
  await p.getByLabel("Preview theme").selectOption("journal");
  await button(p, "My picks").click();
  await expect(p.locator(".dg-option")).toHaveCount(30);
  await expect(p.locator("#part-hero .hero")).toHaveAttribute(
    "data-layout",
    "C",
  );
  await button(p, "Homepage").click();
  await expect(p.locator(".dg-home .pc.journal .hero")).toHaveAttribute(
    "data-layout",
    "C",
  );
  await expect(p.locator(".dg-home header")).toHaveAttribute(
    "data-layout",
    "B",
  );
  await expect(p.locator(".dg-home .stats")).toHaveCount(0);
  const code = await p.evaluate((key) => localStorage.getItem(key), designKey);
  expect(decodePicks(code).variants.stats).toBe("C");
  expect(await p.evaluate((key) => localStorage.getItem(key), storageKey)).toBe(
    null,
  );
  await ready(p);
  await expect(opt(p, "hero", "C")).toHaveAttribute("aria-pressed", "true");
  await button(p, "Reset choices").click();
  await expect(opt(p, "hero", "A")).toHaveAttribute("aria-pressed", "true");
  await button(p, "Undo").click();
  await expect(opt(p, "hero", "C")).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});
test("The editor stages a selection without replacing text, sections or per-section overrides", async ({
  page: p,
}) => {
  await ready(p);
  const doc = structuredClone(initial);
  doc.sections[0].body = "Keep this custom intro.";
  doc.sections[1].variant = "B";
  doc.appearance = { footerText: "Keep my footer" };
  await p.evaluate(
    ([k, d]) => localStorage.setItem(k, JSON.stringify(d)),
    [storageKey, doc],
  );
  await ready(p);
  await opt(p, "hero", "B").click();
  await opt(p, "feature", "C").click();
  await opt(p, "footer", "A").click();
  await opt(p, "faq", "B").click();
  await button(p.locator(".dg-bar"), "Use in editor").click();
  const popup = p.waitForEvent("popup");
  await p.getByRole("link", { name: "Open in editor" }).click();
  const editor = await popup;
  await expect(editor.getByText("Apply choices to draft")).toBeVisible();
  await expect(editor.locator(".hero")).toHaveAttribute("data-layout", "A");
  await button(editor, "Apply choices to draft").click();
  await expect(editor.locator(".hero")).toHaveAttribute("data-layout", "B");
  await expect(editor.locator(".feature")).toHaveAttribute("data-layout", "C");
  await expect(editor.locator("footer strong")).toHaveText("Keep my footer");
  await expect(editor.locator(".splash p")).toHaveText(doc.sections[0].body);
  await button(editor, "Undo").click();
  await expect(editor.locator(".hero")).toHaveAttribute("data-layout", "A");
  await button(editor, "Redo").click();
  await editor.getByRole("button", { name: /^Episode spotlight/ }).click();
  await editor
    .getByRole("group", { name: "Layout style" })
    .getByRole("button")
    .nth(1)
    .click();
  await expect(editor.locator(".feature")).toHaveAttribute("data-layout", "B");
  await button(editor, "Use default").click();
  await expect(editor.locator(".feature")).toHaveAttribute("data-layout", "C");
  await editor.getByRole("button", { name: /Homepage/ }).click();
  await editor.getByRole("button", { name: /Add section/ }).click();
  await button(editor, "FAQ").click();
  await expect(editor.locator(".faq")).toHaveAttribute("data-layout", "B");
  expect(
    await p.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)),
      storageKey,
    ),
  ).toEqual(doc);
  await button(editor, "Save demo").click();
  await expect(editor.getByRole("status").first()).toContainText("Saved");
  await ready(p, "/");
  await expect(p.locator(".hero")).toHaveAttribute("data-layout", "B");
  await expect(p.locator("footer")).toHaveAttribute("data-layout", "A");
  await expect(p.locator(".faq")).toHaveAttribute("data-layout", "B");
  await expect(p.locator(".reviews,.sponsor,.event")).toHaveCount(0);
});
test("Review links keep local picks private and invalid codes cannot be imported", async ({
  page: p,
}) => {
  const picks = picksFor(initial);
  picks.variants.about = "B";
  const link = encodePicks(picks);
  expect(decodePicks(link)).toEqual(picks);
  expect(decodePicks(link.replace("press", "invalid"))).toBeNull();
  await ready(p, "/designs/?set=" + link + "#about");
  await expect(opt(p, "about", "B")).toHaveAttribute("aria-pressed", "true");
  await opt(p, "about", "C").click();
  expect(await p.evaluate((key) => localStorage.getItem(key), designKey)).toBe(
    null,
  );
  await p.reload();
  await expect(opt(p, "about", "C")).toHaveAttribute("aria-pressed", "true");
  await ready(p, "/dashboard/");
  await p.getByRole("button", { name: /^Design/ }).click();
  await p.getByRole("tab", { name: "Sections" }).click();
  await p.getByText("Import or copy style code").click();
  await p.getByLabel("Style code").fill("PC1-bad");
  await expect(p.getByRole("alert")).toContainText("Check the code");
  await expect(button(p, "Apply choices to draft")).toHaveCount(0);
  await p.getByLabel("Style code").fill(link);
  await button(p, "Apply choices to draft").click();
  await expect(p.locator(".about")).toHaveAttribute("data-layout", "B");
});
test("All layouts fit desktop and mobile screens across the four themes", async ({
  page: p,
}) => {
  test.setTimeout(60000);
  await ready(p);
  await button(p, "Phone").click();
  await expect(p.locator(".isPhone .dg-frame>.pc").first()).toBeVisible();
  expect(
    await p
      .locator(".dg-frame>.pc")
      .first()
      .evaluate((e) => e.clientWidth),
  ).toBeLessThanOrEqual(390);
  await button(p, "Desktop").click();
  for (const t of Object.keys(themes)) {
    await p.getByLabel("Preview theme").selectOption(t);
    for (const w of [320, 390, 780, 1024, 1440]) {
      await p.setViewportSize({ width: w, height: 880 });
      await p.evaluate(() => document.fonts.ready);
      expect
        .soft(
          await p.evaluate(() => document.documentElement.scrollWidth),
          t + w,
        )
        .toBe(w);
      expect
        .soft(
          await p
            .locator(".dg-frame .paper")
            .evaluateAll((els) =>
              els
                .filter((el) => el.scrollWidth > el.clientWidth + 1)
                .map(
                  (el) =>
                    el.closest(".dg-partGroup").id +
                    el.closest(".dg-option").dataset.option,
                ),
            ),
          t + w,
        )
        .toEqual([]);
    }
  }
});

test("A portable review copy opens offline with the chosen starting layouts", async ({
  page: p,
  context,
}, info) => {
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await context.setOffline(true);
  await p.goto(pathToFileURL(resolve("docs/design-library.html")).href);
  await expect(p.locator(".dg-option")).toHaveCount(90);
  await opt(p, "hero", "C").click();
  await p.getByLabel("Preview theme").selectOption("night");
  await button(p.locator(".dg-bar"), "Save picks").click();
  const download = p.waitForEvent("download");
  await button(p, "Download review copy").click();
  const path = info.outputPath("review.html");
  await (await download).saveAs(path);
  await p.goto(pathToFileURL(path).href);
  await expect(opt(p, "hero", "C")).toHaveAttribute("aria-pressed", "true");
  await expect(p.getByLabel("Preview theme")).toHaveValue("night");
  await p
    .locator("#part-hero img")
    .first()
    .evaluate((i) => i.decode());
  await opt(p, "hero", "B").click();
  await button(p, "Reset choices").click();
  await expect(opt(p, "hero", "C")).toHaveAttribute("aria-pressed", "true");
  await opt(p, "hero", "B").click();
  await p.reload();
  await expect(opt(p, "hero", "C")).toHaveAttribute("aria-pressed", "true");
  await button(p, "Homepage").click();
  await expect(p.locator(".dg-home .hero")).toHaveAttribute("data-layout", "C");
  expect(errors).toEqual([]);
});
test("The local gallery exports the initial picks to a separate walkthrough", async ({
  page: p,
  context,
}, info) => {
  await ready(p);
  await opt(p, "header", "B").click();
  await button(p.locator(".dg-bar"), "Use in editor").click();
  const pending = p.waitForEvent("download");
  await button(p, "Download review copy").click();
  const file = info.outputPath("walkthrough.html");
  await (await pending).saveAs(file);
  await context.setOffline(true);
  await p.goto(pathToFileURL(file).href);
  await expect(opt(p, "header", "B")).toHaveAttribute("aria-pressed", "true");
  await expect(p.locator(".dg-option")).toHaveCount(90);
});
