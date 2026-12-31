import { test, expect } from "@playwright/test";

// Fail fast if any page throws an uncaught runtime or console error.
function trackErrors(page) {
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("response", (res) => {
    if (res.status() >= 400) errors.push(`${res.status()} ${res.url()}`);
  });
  return errors;
}

async function openDashboard(page) {
  await page.goto("/dashboard/");
  await expect(page.getByRole("heading", { name: /Welcome back/i })).toBeVisible();
}

test.describe("Dashboard end-to-end updates", () => {
  test("Homepage: edit copy, switch layout, reorder, add section, and persist to live site", async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await openDashboard(page);

    await page.getByRole("button", { name: /Homepage/i }).click();
    await expect(page.getByRole("heading", { name: "Homepage" })).toBeVisible();

    // Edit Show intro copy & layout
    await page.getByRole("button", { name: "Edit Show intro" }).click();
    await expect(page.getByRole("heading", { name: "Show intro" })).toBeVisible();
    await page.getByLabel("Small label").fill("Fresh weekly podcast");
    await page.getByRole("button", { name: "Center stage" }).click();
    await expect(
      page.locator(".edFrame .hero"),
    ).toHaveAttribute("data-layout", "B");

    // Go back to Homepage and add an Announcement section
    await page.getByRole("button", { name: "Homepage" }).click();
    await page.getByRole("button", { name: "Add section" }).click();
    await page.getByLabel("Find a section").fill("Announcement");
    await page.getByRole("button", { name: "Announcement" }).click();
    await page.getByLabel("Message").fill("Live tour dates announced!");
    await page.getByRole("button", { name: "Done" }).click();

    // Reorder a section down then save
    await page.getByRole("button", { name: "Move down" }).first().click();
    await page.getByRole("button", { name: "Save demo" }).click();
    await expect(page.getByRole("status")).toContainText(/Saved/i);

    // Verify changes are live on the public site
    await page.goto("/");
    await expect(page.locator("main")).toContainText("Fresh weekly podcast");
    await expect(page.locator("main")).toContainText("Live tour dates announced!");
    await expect(page.locator(".hero")).toHaveAttribute("data-layout", "B");
    expect(errors).toEqual([]);
  });

  test("Design Style & Saved looks: customize theme, save named look, switch, and restore", async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await openDashboard(page);

    await page.getByRole("button", { name: /Design/i }).click();
    await expect(page.getByRole("heading", { name: "Style & Colors" })).toBeVisible();

    // Switch theme, tweak button shape & follow label
    await page.getByRole("button", { name: /After Hours/i }).click();
    await page.getByRole("button", { name: "Square" }).click();
    await page.getByLabel("Follow button text").fill("Listen");

    // Save current look
    await page.getByRole("button", { name: "Save current" }).click();
    await page.getByPlaceholder(/Name this look/i).fill("Late Night");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(
      page.locator(".savedLookBtn", { hasText: "Late Night" }),
    ).toBeVisible();

    // Switch away to The Press, then restore Late Night in 1 tap
    await page.getByRole("button", { name: /The Press/i }).click();
    await expect(page.locator(".edFrame .pc.press")).toBeVisible();
    await page.locator(".savedLookBtn", { hasText: "Late Night" }).click();
    await expect(page.locator(".edFrame .pc.night")).toBeVisible();

    // Save and verify on public site
    await page.getByRole("button", { name: "Save demo" }).click();
    await expect(page.getByRole("status")).toContainText(/Saved/i);
    await page.goto("/");
    await expect(page.locator(".pc.night")).toBeVisible();
    await expect(page.locator("header")).toContainText("Listen");
    expect(errors).toEqual([]);
  });

  test("Design Sections: change active section style and 1-tap Add unused section", async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await openDashboard(page);

    await page.getByRole("button", { name: /Design/i }).click();
    await page.getByRole("tab", { name: "Sections" }).click();
    await expect(page.getByRole("heading", { name: "Section styles" })).toBeVisible();

    // Change Show intro style and verify preview updates immediately
    await page.getByRole("button", { name: "Record shop" }).click();
    await expect(page.locator(".edFrame .hero")).toHaveAttribute(
      "data-layout",
      "C",
    );

    // Expand Not on homepage and 1-tap Add an unused section (Start here)
    await page.getByText(/Not on homepage/i).click();
    const addBtn = page
      .locator(".chipField.isUnused", { hasText: "Start here" })
      .locator(".sectionEnableBtn");
    await expect(addBtn).toBeVisible();
    await addBtn.click();

    await page.getByRole("button", { name: "Save demo" }).click();
    await expect(page.getByRole("status")).toContainText(/Saved/i);
    expect(errors).toEqual([]);
  });

  test("Episodes: picker sheet search, season filter, topics, notes, chapters, and live episode page", async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await openDashboard(page);

    await page.getByRole("button", { name: /Episodes/i }).click();
    await expect(page.getByRole("heading", { name: "Episodes" })).toBeVisible();

    // Open episode picker sheet, search, filter by season, and select an episode
    await page.locator(".episodePickerBtn").click();
    const dialog = page.getByRole("dialog", { name: "Choose episode" });
    await expect(dialog).toBeVisible();

    const search = dialog.getByPlaceholder("Search episodes…");
    await search.fill("Miss");
    await expect(dialog.locator(".epSheetRow")).toHaveCount(1);
    await dialog.getByRole("button", { name: "Clear search" }).click();

    await dialog.getByRole("tab", { name: "Season 2" }).click();
    await expect(dialog.locator(".epSheetRow").first()).toContainText(/S2E/);
    await dialog.locator(".epSheetRow").first().click();
    await expect(dialog).toBeHidden();

    // Add a custom topic, additional note, and chapter
    await page.getByPlaceholder("Add a topic…").fill("Election Special");
    await page.locator(".inlineAddBtn").click();
    await page.getByLabel("Additional notes").fill("Bonus commentary recorded live.");
    await page.getByText(/^Chapters/).click();
    await page.getByRole("button", { name: "Add chapter" }).click();

    await page.getByRole("button", { name: "Save demo" }).click();
    await expect(page.getByRole("status")).toContainText(/Saved/i);

    // Confirm edits show live in the episode preview
    await expect(page.locator(".edFrame")).toContainText("Election Special");
    await expect(page.locator(".edFrame")).toContainText(
      "Bonus commentary recorded live.",
    );
    expect(errors).toEqual([]);
  });

  test("Pages & Header menu: create custom page, back navigation, and edit menu links", async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await openDashboard(page);

    await page.getByRole("button", { name: /Pages & Menu/i }).click();
    await expect(page.getByRole("heading", { name: "Pages" })).toBeVisible();

    // Open Homepage from Pages and verify ← Pages back breadcrumb works
    await page.locator(".pageRow", { hasText: "Homepage" }).click();
    await page.getByRole("button", { name: "Pages" }).click();
    await expect(page.getByRole("heading", { name: "Pages" })).toBeVisible();

    // Create a custom page and add it to the header menu
    await page.getByRole("button", { name: "New page" }).click();
    await page.getByLabel("Page title").fill("Press Kit");
    await page.getByLabel("Show in header menu").check();
    await page.getByRole("button", { name: /All pages/i }).click();

    // Switch to Header menu, verify Press Kit pill appears, expand & edit a link
    await page.getByRole("tab", { name: "Header menu" }).click();
    await expect(page.locator(".navPreviewBar")).toContainText("Press Kit");
    await page.locator(".navToggle").first().click();
    await page.getByLabel("Menu label").fill("All Shows");
    await expect(page.locator(".navPreviewBar")).toContainText("All Shows");

    await page.getByRole("button", { name: "Save demo" }).click();
    await expect(page.getByRole("status")).toContainText(/Saved/i);
    await page.goto("/");
    await expect(page.locator("header")).toContainText("All Shows");
    await expect(page.locator("header")).toContainText("Press Kit");
    expect(errors).toEqual([]);
  });

  test("Show & Links + Undo/Redo + History toggle & restore", async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await openDashboard(page);

    // Edit Show & Links
    await page.getByRole("button", { name: /Show & Links/i }).click();
    await expect(page.getByRole("heading", { name: "Show & Links" })).toBeVisible();
    await page.getByLabel("Show explicit labels").click({ force: true });
    await page.getByRole("button", { name: "Save demo" }).click();
    await expect(page.getByRole("status")).toContainText(/Saved/i);

    // Make another edit, test Undo & Redo
    const spotifyInput = page.getByRole("textbox", { name: "Spotify" });
    await spotifyInput.fill("https://open.spotify.com/show/test");
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(spotifyInput).not.toHaveValue(
      "https://open.spotify.com/show/test",
    );
    await page.getByRole("button", { name: "Redo" }).click();
    await expect(spotifyInput).toHaveValue(
      "https://open.spotify.com/show/test",
    );

    // Toggle History open and closed with the clock icon
    const historyBtn = page.getByRole("button", { name: "History" });
    await historyBtn.click();
    await expect(historyBtn).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("heading", { name: "History" })).toBeVisible();
    await expect(page.locator(".histChanges")).toBeVisible();

    // Clicking clock icon again returns to Show & Links
    await historyBtn.click();
    await expect(page.getByRole("heading", { name: "Show & Links" })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("Mobile (390x844): PiP auto-open/pause/tuck and zero horizontal overflow", async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await openDashboard(page);

    const assertNoHorizontalOverflow = async () => {
      const overflow = await page.evaluate(() => {
        const panel = document.querySelector(".edPanel");
        const offenders = [];
        if (panel) {
          const pr = panel.getBoundingClientRect();
          for (const el of panel.querySelectorAll("*")) {
            const r = el.getBoundingClientRect();
            if (r.right > pr.right + 1)
              offenders.push(`${el.tagName}.${el.className}(+${Math.round(r.right - pr.right)})`);
          }
        }
        return {
          docOverflow:
            document.documentElement.scrollWidth > window.innerWidth + 1,
          panelOverflow: panel
            ? panel.scrollWidth > panel.clientWidth + 1
            : false,
          offenders: offenders.slice(0, 5),
        };
      });
      expect(overflow.docOverflow).toBe(false);
      expect(overflow.offenders).toEqual([]);
      expect(overflow.panelOverflow).toBe(false);
    };

    await assertNoHorizontalOverflow();

    // Entering Homepage auto-opens PiP in Desktop mode
    await page.getByRole("button", { name: /Homepage/i }).click();
    await expect(page.locator(".pipWindow")).toBeVisible();
    await expect(
      page.locator(".pipModes button", { hasText: "Desktop" }),
    ).toHaveAttribute("aria-pressed", "true");
    await assertNoHorizontalOverflow();

    // Returning to Dashboard tucks the active PiP
    await page.getByRole("button", { name: "Dashboard" }).click();
    await expect(page.locator(".pipWindow.isTucked")).toBeVisible();

    // Entering Episodes re-opens PiP, opening Episode Picker hides it, closing restores it
    await page.getByRole("button", { name: /Episodes/i }).click();
    await expect(page.locator(".pipWindow")).toBeVisible();
    await assertNoHorizontalOverflow();

    await page.locator(".episodePickerBtn").click();
    await expect(page.getByRole("dialog", { name: "Choose episode" })).toBeVisible();
    await expect(page.locator(".pipWindow")).toBeHidden();
    await page.getByRole("button", { name: "Close" }).click();
    await expect(page.locator(".pipWindow")).toBeVisible();

    // Opening History closes PiP cleanly
    await page.getByRole("button", { name: "History" }).click();
    await expect(page.locator(".pipWindow")).toBeHidden();
    await assertNoHorizontalOverflow();

    expect(errors).toEqual([]);
  });

  test("Custom colors, fonts & spacing persist as live CSS tokens on /", async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await openDashboard(page);

    await page.getByRole("button", { name: /Design/i }).click();
    await page.getByLabel("Background").fill("#fef2f2");
    await page.getByLabel("Buttons & links").fill("#7c3aed");
    await page
      .getByRole("group", { name: "Heading font" })
      .getByRole("button", { name: "Fraunces" })
      .click();
    await page
      .getByRole("group", { name: "Section spacing" })
      .getByRole("button", { name: "Spacious" })
      .click();

    await page.getByRole("button", { name: "Save demo" }).click();
    await expect(page.getByRole("status")).toContainText(/Saved/i);

    await page.goto("/");
    await expect(page.locator(".pc")).toHaveAttribute(
      "style",
      /--paper:\s*#fef2f2/,
    );
    await expect(page.locator(".pc")).toHaveAttribute(
      "style",
      /--blue:\s*#7c3aed/,
    );
    await expect(page.locator(".pc")).toHaveAttribute("style", /Fraunces/);
    await expect(page.locator(".pc")).toHaveAttribute("data-spacing", "airy");
    expect(errors).toEqual([]);
  });

  test("Episode artwork upload, preview update, save, and restore default", async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await openDashboard(page);

    // Valid 1x1 PNG buffer
    const tinyPng = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=",
      "base64",
    );

    await page.getByRole("button", { name: /Episodes/i }).click();
    await expect(page.locator(".artSub")).toHaveText("Using show artwork");

    await page.locator('.artCard input[type="file"]').setInputFiles({
      name: "custom-cover.png",
      mimeType: "image/png",
      buffer: tinyPng,
    });
    await expect(page.locator(".artSub")).toHaveText("Custom artwork");
    await expect(page.locator(".artThumb")).toHaveAttribute(
      "src",
      /^data:image\//,
    );

    await page.getByRole("button", { name: "Save demo" }).click();
    await expect(page.getByRole("status")).toContainText(/Saved/i);

    // Remove custom artwork and verify default restores
    await page.getByRole("button", { name: "Remove custom artwork" }).click();
    await expect(page.locator(".artSub")).toHaveText("Using show artwork");
    await page.getByRole("button", { name: "Save demo" }).click();
    await expect(page.getByRole("status")).toContainText(/Saved/i);
    expect(errors).toEqual([]);
  });

  test("Delete section, delete custom page, and delete Saved look", async ({
    page,
  }) => {
    const errors = trackErrors(page);
    page.on("dialog", (d) => d.accept());
    await openDashboard(page);

    // 1. Delete a Saved look
    await page.getByRole("button", { name: /Design/i }).click();
    await page.getByRole("button", { name: "Save current" }).click();
    await page.getByPlaceholder(/Name this look/i).fill("Temp Look");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(
      page.locator(".savedLookBtn", { hasText: "Temp Look" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Delete Temp Look" }).click();
    await expect(
      page.locator(".savedLookBtn", { hasText: "Temp Look" }),
    ).toHaveCount(0);

    // 2. Delete a homepage section (Host profile)
    await page.getByRole("button", { name: "Dashboard" }).click();
    await page.getByRole("button", { name: /Homepage/i }).click();
    await page.getByRole("button", { name: "Edit Host profile" }).click();
    await page.getByRole("button", { name: "Remove section" }).click();
    await expect(
      page.getByRole("button", { name: "Edit Host profile" }),
    ).toHaveCount(0);

    // 3. Create then delete a custom page
    await page.getByRole("button", { name: "Dashboard" }).click();
    await page.getByRole("button", { name: /Pages & Menu/i }).click();
    await page.getByRole("button", { name: "New page" }).click();
    await page.getByLabel("Page title").fill("Temp Page");
    await page.getByRole("button", { name: "Delete page" }).click();
    await expect(
      page.locator(".pageRow", { hasText: "Temp Page" }),
    ).toHaveCount(0);

    await page.getByRole("button", { name: "Save demo" }).click();
    await expect(page.getByRole("status")).toContainText(/Saved/i);
    await page.goto("/");
    await expect(page.locator("#host")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("History restore reverts back to an earlier saved snapshot", async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await openDashboard(page);

    // Save snapshot 1: After Hours
    await page.getByRole("button", { name: /Design/i }).click();
    await page.getByRole("button", { name: /After Hours/i }).click();
    await page.getByRole("button", { name: "Save demo" }).click();
    await expect(page.getByRole("status")).toContainText(/Saved/i);

    // Save snapshot 2: Sunday Edition
    await page.getByRole("button", { name: /Sunday Edition/i }).click();
    await page.getByRole("button", { name: "Save demo" }).click();
    await expect(page.getByRole("status")).toContainText(/Saved/i);

    // Open History and restore the After Hours snapshot
    await page.getByRole("button", { name: "History" }).click();
    const afterHoursRow = page.locator(".histRow", { hasText: "After Hours" });
    await expect(afterHoursRow).toBeVisible();
    await afterHoursRow.getByRole("button", { name: "Restore" }).click();

    await page.getByRole("button", { name: "Save demo" }).click();
    await expect(page.getByRole("status")).toContainText(/Saved/i);

    await page.goto("/");
    await expect(page.locator(".pc.night")).toBeVisible();
    expect(errors).toEqual([]);
  });
});
