# Poplitically Correct

Astro generates the homepage and a page per podcast episode. A React editor shares its section definitions and preview with the public site. It runs locally without credentials or as a custom tool in Sanity Studio.

## Quick start

Use Node 24. From this directory, run `npm ci` and `npm run dev`. Open [the dashboard](http://127.0.0.1:4321/dashboard/) and [the site](http://127.0.0.1:4321/) in the same browser. Use the port printed by Astro if it differs.

1. Choose **Edit homepage** or [go straight to the editor](http://127.0.0.1:4321/editor/). Switch between The Press, Original Blue, After Hours and Sunday Edition. Try Phone to see the narrow layout.
2. Open **Show intro**. Change the description. **Done** goes back to the section list.
3. Open **Episode spotlight** and choose an older conversation. Choose **Always use newest** to follow the feed again.
4. Use **Add section** to create an announcement. Enter a message and an optional date to take it down. The date uses the visitor's calendar when the page loads.
5. Drag sections or use the arrow buttons. Toggle visibility with the eye. Try the host image position switch. Use **Undo** to reverse edits.
6. Click **Save demo**, then open the saved site with the arrow in the top bar. Play an episode, search the archive, or copy a link from an episode page. **Restore original demo** followed by **Save demo** resets this browser.

Demo changes stay in local storage for this browser and origin. The editor autosaves a recovery draft in IndexedDB after a brief pause. Wait for **Draft saved in browser** before leaving. On return, choose **Recover draft** or **Discard draft**. **Review and restore** lists pending changes and up to eight previous saves in this browser. Restore loads a draft for review. Clearing browser data removes local saves and backups. Use one editing tab at a time. Demo images are compressed and subject to browser storage limits. The newsletter starts hidden. Add the provider's signup page URL before enabling it. No subscriber data is collected on this site.

## Compare designs before the walkthrough

Open [the design library](http://127.0.0.1:4321/designs/) or double-click `docs/design-library.html` (generated via `npm run designs`) in your file manager. The library has 90 layouts across all 25 homepage modules, the header, footer, player, episode page and Watch page. A keeps the original layout, including Float for audio.

1. In **Compare**, choose a theme and scroll or jump to a section. Pick A, B or C for each part. On a wide screen **Phone** shows narrow previews side by side.
2. **My picks** shows your selections, including optional modules. **Homepage** shows only enabled sections with their current content and layout overrides. The standalone file uses the demo homepage. The local route starts with your saved demo, and a connected build uses its published snapshot.
3. For a walkthrough, choose **Use in editor → Download review copy** or **Save picks → Download review copy** in the standalone file. Share the downloaded HTML file with a reviewer—it starts with your selections every time, even if they try other options. Playback, external images and platform links need internet access. The site version also offers **Open review copy** and a review link. Localhost links only work on the computer running the site.
4. To use the designs, choose **Use in editor → Open in editor**. If the editor is already open, go to **Module designs** there. You can also use **Copy design code** in either gallery and paste it into **Module designs**. Review the changes and select **Apply choices to draft**. Undo reverses the group. **Save demo** or **Publish** is a separate step.

The design code holds only a theme and layout choices. Gallery examples, text, media, visibility and page order never travel in the code. Section layout overrides take priority over defaults, including on custom pages. Choose **Use site default** to follow the shared layout again. The gallery saves picks separately in the browser where storage is available. A downloaded review copy is a reliable way to keep a particular combination.

Run `npm run designs` after changing the gallery, feed or shared components to rebuild the standalone HTML in `docs/`. The downloadable template is served from that file at build time.

## Editing scope

The homepage supports Show intro, Episode spotlight, Episode archive, About the show, Host profile, Guest spotlight, Newsletter, Announcement, Sponsor, Live event and Text & image. Listening and social links are site-wide. Section text is plain text. The site generates navigation from visible sections. The episode archive follows the podcast feed. Edit episode metadata at the podcast host. Open **Privacy policy** below the listening links to edit the page title, introduction, sections, public contact email and revision date. With no email set, the contact link uses the show’s Instagram. The policy follows the site theme. Review the wording and update the date before publishing. The 404 page follows the selected design too.

Use **Customize design** to adjust colors, heading and body fonts, button shape and spacing. Reset affects just the current theme. The header logo, browser icon, Follow button label, sticky header and footer preferences apply across themes. Check contrast and phone layouts after customizing.

Click text, photos or an episode in the preview to edit that content. Use **Duplicate section** to try a variation and **Revert section** to recover its last saved settings. Pages can also be duplicated. Undo and redo apply until saving. The dashboard icon returns to the overview.

## Website presets

Open **Website presets** at the top of the editor. Choose Classic Podcast, The Creator, The Publication, Community or Media & Business. Preview each with any theme and switch to Phone to check the narrow layout. **Cancel preview** leaves the current draft unchanged. **Apply layout** updates the draft. Use Undo before saving, or choose Save demo or Publish to keep it.

A layout reuses one matching homepage section per slot and adds starter content where available. Extra sections move to the end of the list with visibility off. A later preset can bring them back. Sections you explicitly hide stay hidden. Supply missing content such as newsletter links, videos, sponsors and reviews before enabling those sections. Navigation settings remain in place, but links to hidden sections disappear until their targets are visible again.

## Listening and episode pages

**Listen on** opens an episode in the selected app or a new browser tab. The picker uses enabled listening services from **Listening and social links**. The feed refresh saves Spotify, Apple Podcasts and iHeart episode matches when available. Unmatched destinations are labeled **Show page**.

The player continues across internal links in the same tab. Use the 15-second rewind, 30-second skip and playback speed controls. Click the player title to open the episode. **Share current time** copies a link with a start time. A visitor presses Play to start at that point.

The archive has season and topic filters, full-text search, Favorites and Recent. Favorites, recent plays and resume points live in local browser storage. They do not sync across devices. The editor preview uses temporary listening state. A full reload stops playback and keeps the resume point.

In **Episode details**, select an episode from the feed. All additions are optional and tied to the episode's feed ID. Use comma-separated topics to replace the keyword suggestions. Related episodes default to shared topics. Pick specific episodes to override that list.

- Paste the transcript as plain text. Listeners can search it by line. Transcripts and chapter titles are supplied by the editor.
- Enter one chapter per line, such as `00:00 Introduction` or `01:05:30 Closing thoughts`. Times must increase and stay within the episode.
- Enter sources as `Title | https://example.org`, one per line. Additional notes, an image, Spotify episode or YouTube URL and sponsor information are optional.
- Link guests using their appearances in a visible **Featured guest directory** section.

## Podcast settings and videos

**Sync podcast** checks this show’s fixed RSS feed from the browser and stages new audio episodes. Save or publish to share them. Until the scheduled snapshot includes a new episode, its link uses `/?listen=GUID`. Existing links keep working. The static snapshot takes priority over staged imports. **Podcast settings** controls detected videos, explicit labels, episode numbers, favorites and listening progress. Changing the Spotify listening link does not switch shows.

[Watch](http://127.0.0.1:4321/watch/) lists available video episodes. The feed script matches the public Spotify for Creators listing and checks public embed metadata for new episodes and the latest six. Use `npm run feed -- --all` for a full recheck. This is best effort and can break if Spotify changes its pages. Previously matched metadata is preserved on request failures. No videos are downloaded. Video players load on demand. Episodes flagged unavailable in embeds link to Spotify. Availability may vary by account or region. Override the automatic match or hide a video in **Episode details**.

## Pages and navigation

Choose **Pages → New page**, enter a title and a unique address, and add at least one visible section. Pages use the same 25 modules as the homepage. Return to **All pages**, then **Homepage**. In **Navigation**, rename or reorder links, link to homepage sections or add external URLs. Removing a menu link keeps its destination page.

Custom pages use shareable query URLs such as `/?page=media`. They load in the browser from the same site document without a hosting rewrite. The initial HTML and social preview are the homepage's. Changing a page address breaks older links. Site data, including transcripts, is loaded as one document. Large collections may eventually need separate transcript storage.

## Optional sections

Use **Add section** to search all 25 section types. The following 14 are optional. Add one to see its preview. Expand a numbered entry to edit it, use the arrows to change its position, or add another entry below it. Hide an unfinished section to save it for later. Hidden content in a public Sanity dataset is still public.

| Section | How to use it |
| --- | --- |
| Start here | Pick introductory episodes and explain why listeners should start with each one. |
| Episode collection | Make a themed playlist with ordered episodes and notes. Add another section for each playlist. |
| Featured guest directory | Give each guest a photo, bio, website and any number of episode appearances. |
| Video gallery | Paste a Spotify episode, YouTube or Shorts URL and optionally upload a cover. The player loads on click. |
| Listener reviews | Enter a review, attribution, optional star rating and source link. |
| Quote spotlight | Credit the speaker and optionally link to an episode. |
| Resource list | Share links with commentary and an optional episode. |
| Photo gallery | Upload photos, add image descriptions and captions. Listeners can enlarge the photos. |
| FAQ | Add expandable questions with answers and optional links. |
| Contact | Provide a public email or external contact page for each type of inquiry. |
| Merchandise | Link product cards with prices and photos to an external shop. |
| Support the show | Link to donation, membership or other support pages. |
| Statistics | Edit the initial snapshot of episodes and seasons or add your own figures. |
| Press kit | Offer the included artwork and portrait or link to hosted files and media coverage. |

Shopping, payments and contact forms are handled off site. Reviews and statistics are maintained manually. If you previously saved a custom privacy notice, review it before enabling videos or new third-party destinations.

## Connect a real Sanity project

1. Use a dedicated Sanity project and a **public** dataset for this site's public content. Never put private notes in it. Hidden sections are also readable through the API. Invite editors with permission to edit documents and upload assets.
2. Copy `.env.example` to `.env`. Fill in `PUBLIC_SANITY_PROJECT_ID` and `PUBLIC_SANITY_DATASET`. Set the same variables in the deployment environment. Do not add write tokens to public variables.
3. Add the exact Studio origins to the project's CORS settings with credentials enabled, including the local preview origin if testing locally. For example, use `http://127.0.0.1:4321` when previewing there.
4. Run `npm run build` and `npm run preview -- --host 127.0.0.1`. Open `/admin/` on the preview port. Studio is built only when a project ID is set. Sign in and publish the starter layout once. The first publish creates the singleton document `website`. Later publishes check the document revision to avoid overwriting another editor's changes. Uploads go to Sanity immediately. Other edits stay in a local draft until you review the changes and confirm **Publish website**. Use a trusted browser for editing.
5. Verify a theme change in a logged-out browser. Configured builds read the published document once and serve that snapshot while the browser loads updates. Before the first publish the starter layout is used. If an update fails, visitors can retry. A build fails if the configured public API cannot be read. Use `SKIP_SANITY_SNAPSHOT=1` only for an offline Studio build check. Publishing updates visitors on reload. Rebuild after significant changes to refresh initial HTML and social metadata. Local demo edits do not migrate into Sanity.
6. Publish **dist** from `npm run build`. Configure the host to serve existing files first and rewrite unmatched `/admin/*` paths to `/admin/index.html` for Studio navigation. Keep the existing domain or update astro.config.mjs. Review the existing privacy notice before launch.

## Episodes and testing

`npm run feed` refreshes the tracked snapshot from [the podcast RSS feed](https://anchor.fm/s/1004fde1c/podcast/rss). Each static episode gets a dedicated social image, podcast structured data and a sitemap entry. Only metadata is stored. The audio streams from the podcast host. Rebuild to add episode pages. The cover image is a local copy of the show's feed artwork.

The GitHub workflow checks the feed every four hours once merged into the default branch. It needs Actions enabled and permission to commit to that branch. Configure hosting to rebuild on feed commits. If the branch is protected or deploys depend on a second GitHub Actions workflow, run the feed command inside a scheduled hosting build instead. A committed snapshot keeps development available during feed outages.

Run `npm run build && npm test` without Sanity environment variables to exercise the demo in Chrome. With CI set, the tests use Playwright Chromium. The suite includes automated accessibility checks at phone and desktop sizes. Check custom content and colors separately. To validate the Studio schema, run `SANITY_STUDIO_PROJECT_ID=yourprojectid npx sanity schema validate`.
