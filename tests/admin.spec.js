import { test, expect } from "@playwright/test";
test("Recover a draft, duplicate a section, undo, redo and restore an older save", async ({
  page,
}) => {
  const button = (name) => page.getByRole("button", { name, exact: true });
  await page.goto("/dashboard/");
  await page.getByRole("button", { name: /^Homepage/ }).click();
  const intro = page.locator(".splash p").first();
  const original = await intro.innerText();
  await intro.click();
  await expect(page.getByLabel("Description")).toBeFocused();
  await page.getByLabel("Description").fill("First edit");
  await button("Revert section").click();
  await expect(intro).toHaveText(original);
  await button("Undo").click();
  await expect(intro).toHaveText("First edit");
  await button("Redo").click();
  await expect(intro).toHaveText(original);
  await button("Undo").click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  page.on("dialog", (d) => d.accept());
  await page.reload();
  await button("Recover draft").click();
  await expect(intro).toHaveText("First edit");
  await intro.click();
  await button("Duplicate section").click();
  await expect(page.locator(".splash")).toHaveCount(2);
  await button("Save demo").click();
  await expect(button("Save demo")).toBeDisabled();
  await button("History").click();
  await page
    .locator(".histRow", { hasText: "The Press" })
    .getByRole("button", { name: "Restore" })
    .click();
  await expect(intro).toHaveText(original);
  await expect(page.locator(".splash")).toHaveCount(1);
});
test("Feed errors are recoverable and new episodes can be saved locally", async ({
  page,
}) => {
  const rss = "https://anchor.fm/s/1004fde1c/podcast/rss";
  await page.route(rss, (r) => r.abort());
  await page.goto("/dashboard/");
  const sync = page.getByRole("button", { name: /Sync feed/i });
  await sync.click();
  await expect(page.getByText(/did not respond/)).toBeVisible();
  await page.route(rss, (r) =>
    r.fulfill({
      contentType: "text/xml",
      body: '<rss xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"><channel><title>Poplitically Correct</title><item><title>Future guest</title><guid>test-new</guid><pubDate>2034-03-10</pubDate><enclosure url="https://example.com/a.mp3"/><itunes:duration>350</itunes:duration></item></channel></rss>',
    }),
  );
  await sync.click();
  await expect(page.getByText("Future guest")).toBeVisible();
  await page.getByText("Save demo").click();
  await expect(page.getByText("Save demo")).toBeDisabled();
  await page.goto("/?listen=test-new");
  await expect(page.locator("h1")).toHaveText("Future guest");
});
