import { test, expect } from "@playwright/test";
import episodes from "../src/data/episodes.json" with { type: "json" };
import { initial, storageKey, themes } from "../src/lib/model.js";
const first = episodes[0];
const url = "/episodes/" + first.id + "/";
const button = (page, name) => page.getByRole("button", { name, exact: true });
async function ready(page, path = "/") {
  await page.goto(path);
  await page.waitForSelector("astro-island:not([ssr])");
}
async function saved(page) {
  await button(page, "Save demo").click();
  await expect(page.getByRole("status").first()).toContainText("Saved");
}
// Deterministic 90-second PCM fixture with range requests for Chrome seeking.
async function localAudio(page) {
  const buffer = Buffer.alloc(44 + 90 * 8000, 128);
  buffer.write("RIFF");
  buffer.writeUInt32LE(buffer.length - 8, 4);
  buffer.write("WAVEfmt ", 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(8000, 24);
  buffer.writeUInt32LE(8000, 28);
  buffer.writeUInt16LE(1, 32);
  buffer.writeUInt16LE(8, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(buffer.length - 44, 40);
  await page.route(first.audio, (route) => {
    const start = Number(
      route
        .request()
        .headers()
        .range?.match(/bytes=(\d+)/)?.[1] || 0,
    );
    return route.fulfill({
      body: buffer.subarray(start),
      status: 206,
      contentType: "audio/wav",
      headers: {
        "accept-ranges": "bytes",
        "content-range":
          "bytes " + start + "-" + (buffer.length - 1) + "/" + buffer.length,
      },
    });
  });
}
test("audio survives navigation and resumes after reload", async ({
  page,
}, info) => {
  await localAudio(page);
  await ready(page);
  await page.locator(".splash button").click();
  const audio = page.locator("audio");
  await expect
    .poll(() => audio.evaluate((a) => a.currentTime))
    .toBeGreaterThan(0);
  await page.getByLabel("Playback speed").selectOption("1.5");
  await button(page, "Forward 30 seconds").click();
  await expect
    .poll(() => audio.evaluate((a) => a.currentTime))
    .toBeGreaterThan(29);
  await button(page, "Back 15 seconds").click();
  await page.locator(".player .now").click();
  await expect(page).toHaveURL(new RegExp(first.id));
  await expect(page.locator(".detail h1")).toHaveText(first.title);
  await expect(audio).toHaveJSProperty("playbackRate", 1.5);
  await page.locator('footer a[href="/privacy/"]').click();
  await expect(page.locator(".policy")).toBeVisible();
  await page.goBack();
  await expect(page.locator(".detail")).toBeVisible();
  await expect(audio).toHaveJSProperty("paused", false);
  await expect
    .poll(() => audio.evaluate((a) => a.currentTime))
    .toBeGreaterThan(14);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(page.locator(".player .vinyl")).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".transport button").first()).toHaveCSS(
    "height",
    "40px",
  );
  await page.screenshot({ path: info.outputPath("audio.png") });
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(375);
  await button(page, "Close player").click();
  await ready(page);
  await button(page, "Recent").click();
  await expect(page.locator("article")).toHaveCount(1);
  await page.locator("article .round").click();
  await expect
    .poll(() => audio.evaluate((a) => a.currentTime))
    .toBeGreaterThan(14);
  await ready(page, url + "?t=45");
  await button(page, "Play from 00:00:45").click();
  await expect
    .poll(() => audio.evaluate((a) => a.currentTime))
    .toBeGreaterThanOrEqual(45);
});
test("favorites and archive filters", async ({ page }) => {
  await ready(page);
  await button(page, "Favorite " + first.title).click();
  await ready(page);
  await button(page, "Favorites").click();
  await expect(page.locator("article")).toHaveCount(1);
  await button(page, "All").click();
  await page.getByLabel("Season", { exact: true }).selectOption("1");
  await page.getByLabel("Topic", { exact: true }).selectOption("Music");
  await expect(page.locator("article strong").first()).toContainText("S1E");
  await page.getByRole("searchbox").fill("Pop Diva");
  await expect(page.locator("article strong")).toContainText("Pop Diva");
});
test("episode supplements preserve RSS and support chapters, transcript and related picks", async ({
  page,
}) => {
  await localAudio(page);
  await page.goto("/editor/");
  await page.getByRole("button", { name: /^Episode archive/ }).click();
  await expect(page.getByLabel("Episodes to show")).toBeVisible();
  await page.getByRole("button", { name: /Dashboard/ }).click();
  await page.getByRole("button", { name: /^Episodes/ }).click();
  await page.getByPlaceholder("Add a topic…").fill("New topic");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByText("Chapters", { exact: true }).click();
  await page.getByRole("button", { name: "Add chapter" }).click();
  await page.getByLabel("Chapter 1 time").fill("wrong");
  await button(page, "Save demo").click();
  await expect(page.getByRole("status").first()).toContainText("chapter times");
  await page.getByLabel("Chapter 1 time").fill("00:00");
  await page.getByLabel("Chapter 1 title").fill("Intro");
  await page.getByRole("button", { name: "Add chapter" }).click();
  await page.getByLabel("Chapter 2 time").fill("00:30");
  await page.getByLabel("Chapter 2 title").fill("First story");
  await page.getByText("Sources & links", { exact: true }).click();
  await page.getByRole("button", { name: "Add source" }).click();
  await page.getByLabel("Source 1 title").fill("Source");
  await page.getByLabel("Source 1 URL").fill("https://example.org");
  await page.getByText("Transcript", { exact: true }).click();
  await page
    .getByLabel("Plain text transcript")
    .fill("Test introduction\nKeyword example");
  await page.getByText("Related episodes", { exact: true }).click();
  await page.locator(".edEpisodes input").first().check();
  await saved(page);
  await ready(page, url);
  await expect(page.locator(".detail p").first()).toContainText(
    first.notes.slice(0, 30),
  );
  await expect(page.locator(".tags")).toContainText("New topic");
  await expect(page.locator(".episode article")).toHaveCount(1);
  await page.getByText("Transcript", { exact: true }).click();
  await page.getByLabel("Find in transcript").fill("keyword");
  await expect(page.locator(".episode details p")).toHaveText(
    "Keyword example",
  );
  await page.getByText("00:00:30 · First story").click();
  await expect
    .poll(() => page.locator("audio").evaluate((a) => a.currentTime))
    .toBeGreaterThanOrEqual(30);
});
test("build a custom page, adjust its menu and follow the direct URL", async ({
  page,
}) => {
  await page.goto("/dashboard/");
  await page.getByRole("button", { name: /^Pages & Menu/ }).click();
  await page.getByRole("button", { name: /New page/ }).click();
  await page.getByLabel("Page title").fill("For the press");
  await page.getByLabel("Web address (URL)").fill("media");
  await page.getByLabel("Show in header menu").check();
  await page.getByRole("button", { name: /Add section/ }).click();
  await button(page, "Press kit").click();
  await page.getByRole("button", { name: /For the press/ }).click();
  await page.getByRole("button", { name: /All pages/ }).click();
  await page.getByRole("tab", { name: "Header menu" }).click();
  await page.locator(".navToggle").last().click();
  await page.getByLabel("Menu label").fill("Media");
  await page.getByTitle("Move link up").last().click();
  await saved(page);
  await ready(page);
  await page.locator("nav").getByText("Media").click();
  await expect(page).toHaveURL(/page=media/);
  await page.reload();
  await expect(page.locator("h1")).toHaveText("For the press");
  await expect(page.locator(".pressKit a")).toHaveCount(2);
  await page.locator("nav").getByText("About").click();
  await expect(page.locator(".splash")).toBeVisible();
});

test("Float shares favorites and playback controls across all four site themes", async ({
  page,
}) => {
  await localAudio(page);
  await ready(page);
  await page.locator(".splash button").click();
  const player = page.getByRole("region", { name: "Audio player" });
  const audio = page.locator("audio");
  await expect(player.locator(".now")).toHaveAttribute("href", url);
  await button(player, "Pause audio").click();
  await button(player, "Mute").click();
  await expect(audio).toHaveJSProperty("muted", true);
  await button(player, "Unmute").click();
  await player.getByLabel("Volume").fill("0.5");
  await expect(audio).toHaveJSProperty("volume", 0.5);
  await player.getByLabel("Seek").fill("45");
  await expect(audio).toHaveJSProperty("currentTime", 45);
  await button(player, "Favorite").click();
  await expect(button(page, "Remove favorite " + first.title)).toBeVisible();
  for (const theme of Object.keys(themes)) {
    await page.evaluate(
      ([key, doc]) => {
        localStorage.setItem(key, JSON.stringify(doc));
        window.dispatchEvent(new StorageEvent("storage", { key }));
      },
      [
        storageKey,
        { ...initial, theme, appearance: { variants: { player: "A" } } },
      ],
    );
    await expect(page.locator(".pc." + theme)).toBeVisible();
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await expect(player.locator(".float")).toBeInViewport({ ratio: 1 });
      expect(
        await player
          .locator(".float")
          .evaluate((d) => d.scrollWidth - d.clientWidth),
      ).toBe(0);
      const expectedPlay = {
        press: "rgb(25, 91, 250)",
        original: "rgb(156, 255, 0)",
        night: "rgb(211, 255, 92)",
        journal: "rgb(189, 54, 39)",
      };
      await expect(player.locator(".play")).toHaveCSS(
        "background-color",
        expectedPlay[theme],
      );
    }
  }
  await button(player, "Play audio").click();
  await expect(audio).toHaveJSProperty("paused", false);
  await button(player, "Close player").click();
  await expect(audio).toHaveJSProperty("paused", true);
  await expect(player).not.toBeVisible();
});

test("Signal and Vinyl keep playback controls on the saved site", async ({
  page,
}) => {
  await localAudio(page);
  for (const [letter, style, width] of [
    ["B", "signal", 1300],
    ["C", "vinyl", 375],
  ]) {
    await page.setViewportSize({ width, height: 820 });
    await ready(page);
    await page.evaluate(
      ([key, doc]) => localStorage.setItem(key, JSON.stringify(doc)),
      [
        storageKey,
        { ...initial, appearance: { variants: { player: letter } } },
      ],
    );
    await ready(page);
    await page.locator(".splash button").click();
    const deck = page.locator(".player .deck." + style);
    await expect(deck).toHaveAttribute("data-playing", "true");
    await button(deck, "Forward 30 seconds").click();
    await expect
      .poll(() => page.locator("audio").evaluate((a) => a.currentTime))
      .toBeGreaterThan(29);
    await button(deck, "Pause audio").click();
    await expect(page.locator("audio")).toHaveJSProperty("paused", true);
    await button(deck, "Play audio").click();
    await deck.locator(".now").click();
    await expect(page).toHaveURL(new RegExp(first.id));
    await expect(deck).toHaveAttribute("data-playing", "true");
  }
});

test("Playback speed stays centered at every rate on the default player", async ({
  page,
}, info) => {
  await localAudio(page);
  await ready(page);
  await page.locator(".splash button").click();
  await page.evaluate(() => document.fonts.ready);
  const deck = page.locator(".player .vinyl");
  const picker = deck.getByLabel("Playback speed");
  for (const width of [1280, 320, 375]) {
    await page.setViewportSize({ width, height: 840 });
    for (const rate of [1, 1.5, 1.75, 2, 0.75, 1.25]) {
      await picker.selectOption(String(rate));
      await expect(page.locator("audio")).toHaveJSProperty(
        "playbackRate",
        rate,
      );
      const label = deck.locator(".speedControl span");
      await expect(label).toHaveText(rate + "×");
      const box = await label.boundingBox();
      const target = await picker.boundingBox();
      for (const [axis, size] of [
        ["x", "width"],
        ["y", "height"],
      ]) {
        expect(box[size]).toBeLessThan(target[size]);
        expect(
          Math.abs(
            box[axis] + box[size] / 2 - (target[axis] + target[size] / 2),
          ),
        ).toBeLessThan(1);
      }
      const skip = await button(deck, "Forward 30 seconds").boundingBox();
      if (width < 570)
        expect(skip.x + skip.width).toBeLessThanOrEqual(target.x);
    }
    await deck.screenshot({ path: info.outputPath("speed-" + width + ".png") });
  }
});

test("Volume stays beside the speaker and responds to pointer and keyboard", async ({
  page,
}, info) => {
  await localAudio(page);
  await ready(page);
  await page.locator(".splash button").click();
  await page.evaluate(() => document.fonts.ready);
  const player = page.locator(".player");
  const slider = player.getByLabel("Volume", { exact: true });
  await slider.click();
  await expect(page.locator("audio")).toHaveJSProperty("volume", 0.5);
  await slider.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuetext", "51%");
  await button(player, "Mute").click();
  await expect(slider).toHaveValue("0");
  await slider.fill("0.65");
  await expect(page.locator("audio")).toHaveJSProperty("muted", false);
  for (const variant of ["C", "A", "B"]) {
    await page.evaluate(
      ([key, doc]) => {
        localStorage.setItem(key, JSON.stringify(doc));
        window.dispatchEvent(new StorageEvent("storage", { key }));
      },
      [
        storageKey,
        { ...initial, appearance: { variants: { player: variant } } },
      ],
    );
    for (const width of [1280, 930, 768, 605, 480, 375, 320]) {
      await page.setViewportSize({ width, height: 820 });
      if (width > 480) {
        const speaker = await button(player, "Mute").boundingBox();
        const box = await slider.boundingBox();
        expect(
          Math.abs(box.y + box.height / 2 - speaker.y - speaker.height / 2),
        ).toBeLessThan(1);
        expect(box.x).toBeGreaterThanOrEqual(speaker.x + speaker.width - 1);
      } else {
        await expect(slider).toBeHidden();
      }
      if ([320, 375, 1280].includes(width))
        await player
          .locator(".deck")
          .screenshot({
            path: info.outputPath("vol-" + variant + width + ".png"),
          });
      const skip = await button(player, "Forward 30 seconds").boundingBox();
      const speed = await player.getByLabel("Playback speed").boundingBox();
      if (width <= 600)
        expect
          .soft(skip.x + skip.width, variant + width)
          .toBeLessThanOrEqual(speed.x);
      expect
        .soft(
          await player
            .locator(".deck")
            .evaluate((el) => el.scrollWidth - el.clientWidth),
          variant + width,
        )
        .toBe(0);
    }
  }
});
