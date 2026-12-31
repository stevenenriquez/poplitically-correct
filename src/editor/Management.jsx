import { duplicateSection, modules, imageSrc, defaults, uid } from "../lib/model";
import { episodeList } from "../lib/feed";
import React, { useEffect, useRef, useState } from "react";
import {
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronsUpDown,
  Plus,
  Trash2,
  ChevronRight,
  Search,
  Check,
  X,
} from "lucide-react";

import { linkFor, supportedVideo } from "../lib/catalog";
import {
  chapters,
  sources,
  extraFor,
  find,
  topics,
  date,
  season,
} from "../lib/library";
import { mediaFor } from "../site/Media";
import { preset, navUrl, pageUrl } from "../lib/navigation";
const key = () => uid("k");

export function managementIssue(doc) {
  const pages = doc.pages || [];
  for (const p of pages) {
    if (
      !p.title.trim() ||
      !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug) ||
      pages.some((other) => other !== p && other.slug === p.slug)
    )
      return {
        message: "Each page needs a title and a unique lowercase web address.",
        page: "pages",
      };
  }
  for (const row of doc.menu || []) {
    if (!row.label.trim() || (row.target === "external" && !linkFor(row.url)))
      return {
        message: "Check the labels and links in Header menu.",
        page: "navigation",
      };
  }
  for (const x of doc.enhancements || []) {
    const e = find(x.episode, doc);
    if (!e) continue;
    const list = chapters(x.chapters);
    if (
      list.some(
        (c, i) =>
          !c ||
          c.start >= e.duration ||
          (i > 0 && c.start <= list[i - 1].start),
      )
    )
      return {
        message:
          e.title + " — Check chapter times (e.g. 00:00, increasing order).",
        page: "episodeEditor",
        episodeId: e.id,
      };
    if (x.video && !supportedVideo(x.video))
      return {
        message: e.title + " — Enter a valid Spotify episode or YouTube URL.",
        page: "episodeEditor",
        episodeId: e.id,
      };
    if (
      (x.sponsorUrl && !linkFor(x.sponsorUrl)) ||
      sources(x.resources).some(({ name, url }) => !name || !linkFor(url))
    )
      return {
        message: e.title + " — Check source and sponsor links.",
        page: "episodeEditor",
        episodeId: e.id,
      };
  }
}

function parseRows(text, split) {
  return (text || "")
    .split("\n")
    .filter((l) => l.trim())
    .map(split);
}

export function EpisodeEditor({ doc, edit, e, select, upload, onModalChange }) {
  const episodes = episodeList(doc);
  const x = extraFor(doc, e);
  const [newTopic, setNewTopic] = useState("");
  const set = (patch) => {
    const merged = {
      _type: "episodeExtra",
      _key: e.id,
      episode: e.id,
      ...x,
      ...patch,
    };
    const hasContent = Object.entries(merged).some(
      ([k, v]) =>
        !["_type", "_key", "episode"].includes(k) &&
        (Array.isArray(v) ? v.length > 0 : Boolean(v)),
    );
    edit({
      enhancements: [
        ...(doc.enhancements || []).filter((v) => v.episode !== e.id),
        ...(hasContent ? [merged] : []),
      ],
    });
  };
  function field(name, label, rows, placeholder) {
    const props = {
      value: x[name] || "",
      placeholder,
      onChange: (ev) => set({ [name]: ev.target.value }),
    };
    return (
      <label>
        {label}
        {rows ? <textarea rows={rows} {...props} /> : <input {...props} />}
      </label>
    );
  }

  // Interactive topics
  const currentTopics = x.topics
    ? x.topics
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
    : [];
  const suggestedTopics = topics({ ...doc, enhancements: [] }, e);
  const setTopics = (list) => set({ topics: list.join(", ") });
  const toggleTopic = (t) => {
    const base = currentTopics.length ? currentTopics : suggestedTopics;
    const next = base.includes(t)
      ? base.filter((v) => v !== t)
      : [...base, t];
    setTopics(next);
  };

  // Structured chapter rows
  const chapterRows = parseRows(x.chapters, (line) => {
    const m = line.trim().match(/^(\S+)\s*(.*)$/);
    return { at: m?.[1] || "", title: m?.[2] || "" };
  });
  const saveChapters = (rows) =>
    set({
      chapters: rows
        .map((r) => [r.at.trim(), r.title.trim()].filter(Boolean).join(" "))
        .filter(Boolean)
        .join("\n"),
    });

  // Structured source rows
  const sourceRows = parseRows(x.resources, (line) => {
    const [name, url] = line.split("|");
    return { name: (name || "").trim(), url: (url || "").trim() };
  });
  const saveSources = (rows) =>
    set({
      resources: rows
        .map((r) =>
          r.name.trim() || r.url.trim()
            ? `${r.name.trim()} | ${r.url.trim()}`
            : "",
        )
        .filter(Boolean)
        .join("\n"),
    });

  const artInput = useRef(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [seasonFilter, setSeasonFilter] = useState("all");
  const [query, setQuery] = useState("");
  const epIndex = episodes.findIndex((item) => item.id === e.id);
  const showArt =
    imageSrc(doc.sections?.find((s) => s._type === "hero")?.image) ||
    "/assets/cover.jpg";
  const thumbFor = (ep) =>
    imageSrc(extraFor(doc, ep)?.image) || mediaFor(doc, ep)?.image || showArt;
  const currentArt = thumbFor(e);

  const seasons = [
    ...new Set(episodes.map(season).filter(Boolean)),
  ].sort((a, b) => Number(b) - Number(a));
  const q = query.trim().toLowerCase();
  const filteredEpisodes = episodes.filter((ep) => {
    if (seasonFilter !== "all" && String(season(ep)) !== seasonFilter)
      return false;
    if (q && !ep.title.toLowerCase().includes(q)) return false;
    return true;
  });

  useEffect(() => {
    onModalChange?.(pickerOpen);
    return () => onModalChange?.(false);
  }, [pickerOpen, onModalChange]);

  useEffect(() => {
    if (!pickerOpen) return;
    const onKey = (ev) => {
      if (ev.key === "Escape") setPickerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pickerOpen]);

  return (
    <>
      <h2>Episodes</h2>
      <div className="episodePickerWrap">
        <span className="episodePickerLabel">
          Choose episode ({episodes.length})
        </span>
        <div className="episodePickerRow">
          <button
            type="button"
            className="episodePickerBtn"
            aria-haspopup="dialog"
            aria-expanded={pickerOpen}
            onClick={() => setPickerOpen(true)}
          >
            <img className="epBtnThumb" src={currentArt} alt="" />
            <span className="epBtnTitle">{e.title}</span>
            <ChevronsUpDown size={15} className="epBtnChevron" />
          </button>
          <div className="episodeStepBtns">
            <button
              type="button"
              aria-label="Newer episode"
              title="Newer episode"
              disabled={epIndex <= 0}
              onClick={() => select(episodes[epIndex - 1].id)}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              aria-label="Older episode"
              title="Older episode"
              disabled={epIndex < 0 || epIndex >= episodes.length - 1}
              onClick={() => select(episodes[epIndex + 1].id)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {pickerOpen && (
        <div
          className="epSheetBackdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Choose episode"
          onClick={(ev) => {
            if (ev.target === ev.currentTarget) setPickerOpen(false);
          }}
        >
          <div className="epSheet">
            <span className="epSheetGrabber" aria-hidden="true" />
            <div className="epSheetHead">
              <strong>
                Choose episode
                <span className="epSheetCount">
                  {filteredEpisodes.length === episodes.length
                    ? episodes.length
                    : `${filteredEpisodes.length} of ${episodes.length}`}
                </span>
              </strong>
              <button
                type="button"
                className="epSheetClose"
                aria-label="Close"
                onClick={() => setPickerOpen(false)}
              >
                <X size={16} />
              </button>
            </div>
            <div className="epSheetSearch">
              <Search size={15} className="epSheetSearchIcon" />
              <input
                type="search"
                inputMode="search"
                placeholder="Search episodes…"
                value={query}
                onChange={(ev) => setQuery(ev.target.value)}
              />
              {query && (
                <button
                  type="button"
                  className="epSheetClear"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                >
                  <X size={12} />
                </button>
              )}
            </div>
            {seasons.length > 1 && (
              <div
                className="epSeasonPills"
                role="tablist"
                aria-label="Filter by season"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={seasonFilter === "all"}
                  onClick={() => setSeasonFilter("all")}
                >
                  All
                </button>
                {seasons.map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="tab"
                    aria-selected={seasonFilter === String(s)}
                    onClick={() => setSeasonFilter(String(s))}
                  >
                    Season {s}
                  </button>
                ))}
              </div>
            )}
            <div className="epSheetList">
              {filteredEpisodes.length === 0 ? (
                <p className="epSheetEmpty">No matching episodes.</p>
              ) : (
                filteredEpisodes.map((ep) => {
                  const selected = ep.id === e.id;
                  const epExtra = extraFor(doc, ep);
                  const hasVideo = !!mediaFor(doc, ep);
                  const meta = [
                    date(ep),
                    hasVideo ? "Video" : null,
                    epExtra?.image ? "Custom art" : null,
                  ]
                    .filter(Boolean)
                    .join(" · ");
                  return (
                    <button
                      key={ep.id}
                      type="button"
                      className={"epSheetRow" + (selected ? " isSelected" : "")}
                      onClick={() => {
                        select(ep.id);
                        setQuery("");
                        setPickerOpen(false);
                      }}
                    >
                      <img
                        className="epSheetThumb"
                        src={thumbFor(ep)}
                        alt=""
                        loading="lazy"
                      />
                      <span className="epSheetMeta">
                        <span className="epSheetTitle">{ep.title}</span>
                        <span className="epSheetSub">{meta}</span>
                      </span>
                      {selected && (
                        <Check size={16} className="epSheetCheck" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
      <p className="quietHint">
        Audio, title, and show notes sync automatically. Add extras below.
      </p>

      <div className="artCard">
        <img className="artThumb" src={currentArt} alt="" />
        <div className="artMeta">
          <span className="artTitle">Episode artwork</span>
          <span className="artSub">
            {x.image ? "Custom artwork" : "Using show artwork"}
          </span>
        </div>
        <div className="artActions">
          <input
            ref={artInput}
            key={e.id}
            type="file"
            className="visuallyHidden"
            accept="image/png,image/jpeg,image/webp"
            onChange={(ev) =>
              upload(ev.target.files?.[0], (image) => set({ image }))
            }
          />
          <button
            type="button"
            className="artUploadBtn"
            onClick={() => artInput.current?.click()}
          >
            {x.image ? "Change" : "Upload"}
          </button>
          {x.image && (
            <button
              type="button"
              className="artRemoveBtn"
              aria-label="Remove custom artwork"
              title="Use show artwork"
              onClick={() => {
                if (artInput.current) artInput.current.value = "";
                set({ image: "" });
              }}
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </div>

      <div className="chipField">
        <span className="chipLabel">Topics</span>
        <div className="topicChips">
          {[...new Set([...suggestedTopics, ...currentTopics])].map((t) => {
            const active = currentTopics.length
              ? currentTopics.includes(t)
              : suggestedTopics.includes(t);
            return (
              <button
                key={t}
                type="button"
                aria-pressed={active}
                onClick={() => toggleTopic(t)}
              >
                {t}
                {active && <X size={12} />}
              </button>
            );
          })}
        </div>
        <div className="inlineAddRow">
          <input
            type="text"
            placeholder="Add a topic…"
            value={newTopic}
            onChange={(ev) => setNewTopic(ev.target.value)}
            onKeyDown={(ev) => {
              if (ev.key === "Enter" && newTopic.trim()) {
                ev.preventDefault();
                const base = currentTopics.length
                  ? currentTopics
                  : suggestedTopics;
                if (!base.includes(newTopic.trim()))
                  setTopics([...base, newTopic.trim()]);
                setNewTopic("");
              }
            }}
          />
          <button
            type="button"
            className="inlineAddBtn"
            disabled={!newTopic.trim()}
            onClick={() => {
              const base = currentTopics.length
                ? currentTopics
                : suggestedTopics;
              if (!base.includes(newTopic.trim()))
                setTopics([...base, newTopic.trim()]);
              setNewTopic("");
            }}
          >
            <Plus size={14} /> Add
          </button>
        </div>
      </div>

      {field("intro", "Additional notes", 3, "Optional note above show notes")}

      <h3>Video</h3>
      <p className="quietHint">
        {e.spotify?.video
          ? e.spotify.playable
            ? "Spotify video matched automatically."
            : "Spotify video found (opens on Spotify)."
          : "No automatic video match."}
      </p>
      {field("video", "Video link", 0, "Paste a YouTube or Spotify link")}
      <label className="toggle">
        <input
          type="checkbox"
          checked={!!x.hideVideo}
          onChange={(ev) => set({ hideVideo: ev.target.checked })}
        />{" "}
        Hide video
      </label>

      <details>
        <summary>
          Chapters{chapterRows.length ? ` (${chapterRows.length})` : ""}
        </summary>
        <div className="structuredList">
          {chapterRows.map((row, i) => (
            <div className="structRow chapterRow" key={i}>
              <input
                aria-label={"Chapter " + (i + 1) + " time"}
                placeholder="00:00"
                value={row.at}
                onChange={(ev) =>
                  saveChapters(
                    chapterRows.map((r, idx) =>
                      idx === i ? { ...r, at: ev.target.value } : r,
                    ),
                  )
                }
              />
              <input
                aria-label={"Chapter " + (i + 1) + " title"}
                placeholder="Chapter title"
                value={row.title}
                onChange={(ev) =>
                  saveChapters(
                    chapterRows.map((r, idx) =>
                      idx === i ? { ...r, title: ev.target.value } : r,
                    ),
                  )
                }
              />
              <button
                type="button"
                aria-label="Remove chapter"
                onClick={() =>
                  saveChapters(chapterRows.filter((_, idx) => idx !== i))
                }
              >
                <X size={15} />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="full"
            onClick={() =>
              saveChapters([
                ...chapterRows,
                {
                  at: chapterRows.length ? "05:00" : "00:00",
                  title: "New chapter",
                },
              ])
            }
          >
            <Plus size={15} /> Add chapter
          </button>
        </div>
      </details>

      <details>
        <summary>
          Sources &amp; links{sourceRows.length ? ` (${sourceRows.length})` : ""}
        </summary>
        <div className="structuredList">
          {sourceRows.map((row, i) => (
            <div className="structRow sourceRow" key={i}>
              <input
                aria-label={"Source " + (i + 1) + " title"}
                placeholder="Article title"
                value={row.name}
                onChange={(ev) =>
                  saveSources(
                    sourceRows.map((r, idx) =>
                      idx === i ? { ...r, name: ev.target.value } : r,
                    ),
                  )
                }
              />
              <input
                type="url"
                aria-label={"Source " + (i + 1) + " URL"}
                placeholder="https://example.org"
                value={row.url}
                onChange={(ev) =>
                  saveSources(
                    sourceRows.map((r, idx) =>
                      idx === i ? { ...r, url: ev.target.value } : r,
                    ),
                  )
                }
              />
              <button
                type="button"
                aria-label="Remove source"
                onClick={() =>
                  saveSources(sourceRows.filter((_, idx) => idx !== i))
                }
              >
                <X size={15} />
              </button>
            </div>
          ))}
          <button
            type="button"
            className="full"
            onClick={() =>
              saveSources([
                ...sourceRows,
                { name: "Source", url: "https://" },
              ])
            }
          >
            <Plus size={15} /> Add source
          </button>
        </div>
      </details>

      <details>
        <summary>Transcript</summary>
        {field("transcript", "Plain text transcript", 8, "Paste transcript…")}
      </details>

      <details>
        <summary>Episode sponsor</summary>
        {field("sponsor", "Sponsor name")}
        {field("sponsorUrl", "Sponsor link", 0, "https://…")}
      </details>

      <details>
        <summary>
          Related episodes{x.related?.length ? ` (${x.related.length})` : ""}
        </summary>
        <p className="quietHint">Leave unchecked for automatic picks.</p>
        <div className="edEpisodes">
          {episodes
            .filter((other) => e !== other)
            .map((other) => (
              <label key={other.id}>
                <input
                  type="checkbox"
                  checked={!!x.related?.includes(other.id)}
                  onChange={(ev) =>
                    set({
                      related: ev.target.checked
                        ? [...(x.related || []), other.id]
                        : x.related.filter((id) => id !== other.id),
                    })
                  }
                />
                {other.title}
              </label>
            ))}
        </div>
      </details>
    </>
  );
}

export function Pages({ doc, edit, choose, openPage, tabBar }) {
  const pages = doc.pages || [];
  function createPage() {
    const slug = "new-page";
    let address = slug,
      i = 1;
    while (pages.some((p) => p.slug === address)) address = slug + "-" + ++i;
    const p = {
      _key: key(),
      _type: "customPage",
      slug: address,
      title: "New page",
      sections: [
        {
          _key: key(),
          _type: "story",
          ...defaults.story,
          body: "",
        },
      ],
    };
    edit({ pages: [...pages, p] });
    choose(p._key);
  }
  return (
    <>
      {tabBar}
      <div className="panelHeadRow">
        <h2>Pages</h2>
        <button type="button" className="addInline" onClick={createPage}>
          <Plus size={14} />
          New page
        </button>
      </div>
      <div className="pagesCard">
        {openPage && (
          <button
            type="button"
            className="pageRow"
            onClick={() => openPage("home")}
          >
            <span className="pageRowMeta">
              <span className="pageRowTitle">Homepage</span>
              <span className="pageRowSub">
                {(() => {
                  const n = doc.sections.filter((s) => !s.hidden).length;
                  return `/ · ${n} visible ${n === 1 ? "section" : "sections"}`;
                })()}
              </span>
            </span>
            <ChevronRight size={16} />
          </button>
        )}
        {pages.map((p) => (
          <button
            key={p._key}
            type="button"
            className="pageRow"
            onClick={() => choose(p._key)}
          >
            <span className="pageRowMeta">
              <span className="pageRowTitle">{p.title || "Untitled"}</span>
              <span className="pageRowSub">
                {(() => {
                  const n = p.sections?.length || 0;
                  return `${pageUrl(p)} · ${n} ${n === 1 ? "section" : "sections"}`;
                })()}
              </span>
            </span>
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
    </>
  );
}

export function PageSettings({ doc, edit, p, back, choose }) {
  const menu = doc.menu ?? preset;
  const inMenu = menu.some((row) => row.target === p._key);
  const slugify = (s) =>
    (s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  function update(patch) {
    if (
      patch.title !== undefined &&
      patch.slug === undefined &&
      (p.slug === "new-page" ||
        /^new-page-\d+$/.test(p.slug) ||
        p.slug === slugify(p.title))
    ) {
      const nextSlug = slugify(patch.title);
      if (
        nextSlug &&
        !doc.pages.some((other) => other !== p && other.slug === nextSlug)
      )
        patch = { ...patch, slug: nextSlug };
    }
    edit({
      pages: doc.pages.map((row) => (row === p ? { ...row, ...patch } : row)),
      menu: menu.map((row) =>
        patch.title !== undefined &&
        row.target === p._key &&
        row.label === p.title
          ? { ...row, label: patch.title }
          : row,
      ),
    });
  }
  return (
    <>
      <button className="backLink" onClick={back}>
        ← All pages
      </button>
      <label>
        Page title
        <input
          value={p.title}
          onChange={(e) => update({ title: e.target.value })}
        />
      </label>
      <label>
        Web address (URL)
        <input
          value={p.slug}
          onChange={(e) =>
            update({
              slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-"),
            })
          }
        />
      </label>
      <p className="quietHint">
        {pageUrl(p)} · Changing this breaks old links.
      </p>
      <label className="toggle">
        <input
          type="checkbox"
          checked={inMenu}
          onChange={(ev) =>
            edit({
              menu: ev.target.checked
                ? [
                    ...menu,
                    {
                      _key: key(),
                      _type: "menuLink",
                      target: p._key,
                      label: p.title || "Page",
                    },
                  ]
                : menu.filter((row) => row.target !== p._key),
            })
          }
        />{" "}
        Show in header menu
      </label>
      <button
        className="full"
        onClick={() => {
          let slug = p.slug + "-copy",
            i = 1;
          while (doc.pages.some((v) => v.slug === slug))
            slug = p.slug + "-copy-" + ++i;
          const copy = {
            ...p,
            _key: key(),
            title: p.title + " copy",
            slug,
            sections: p.sections.map(duplicateSection),
          };
          edit({ pages: [...doc.pages, copy] });
          if (choose) choose(copy._key);
          else back();
        }}
      >
        Duplicate page
      </button>
      <button
        className="remove full"
        onClick={() => {
          if (confirm("Delete this page and all its sections?")) {
            edit({
              pages: doc.pages.filter((row) => row !== p),
              menu: menu.filter((row) => row.target !== p._key),
            });
            back();
          }
        }}
      >
        <Trash2 />
        Delete page
      </button>
    </>
  );
}

function sectionOptionLabel(s) {
  const typeName = modules[s._type][0];
  const secTitle = (s.title || s.label || "").trim();
  if (!secTitle) return typeName;
  const a = typeName.toLowerCase();
  const b = secTitle.toLowerCase();
  if (
    a === b ||
    a.includes(b) ||
    b.includes(a) ||
    a.startsWith(b.replace(/s$/, ""))
  )
    return typeName;
  return `${typeName} · ${secTitle}`;
}

function destinationSummary(doc, row) {
  if (row.target === "home") return "Home";
  if (row.target === "watch") return "Watch";
  if (row.target === "privacy") return "Privacy policy";
  if (row.target === "external") {
    const raw = (row.url || "").trim();
    if (!raw) return "Add website URL";
    return raw.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  }
  const page = (doc.pages || []).find((p) => p._key === row.target);
  if (page) return page.title || "Untitled page";
  const sec = doc.sections.find((s) => s._key === row.target);
  if (sec) return sectionOptionLabel(sec);
  return "Removed section";
}

export function Navigation({ doc, edit, tabBar }) {
  const menu = doc.menu ?? preset;
  const [openKey, setOpenKey] = useState(null);

  function update(row, patch) {
    edit({
      menu: menu.map((item) => (item === row ? { ...row, ...patch } : item)),
    });
  }
  function move(i, d) {
    const next = [...menu];
    next.splice(i + d, 0, ...next.splice(i, 1));
    edit({ menu: next });
  }
  function addLink() {
    const newKey = key();
    edit({
      menu: [
        ...menu,
        {
          _key: newKey,
          _type: "menuLink",
          target: "external",
          label: "New link",
          url: "",
        },
      ],
    });
    setOpenKey(newKey);
  }

  return (
    <>
      {tabBar}
      <div className="panelHeadRow">
        <h2>Header menu</h2>
        <button type="button" className="addInline" onClick={addLink}>
          <Plus size={14} />
          Add link
        </button>
      </div>

      {menu.length > 0 && (
        <div className="navPreviewBar" aria-label="Menu order preview">
          {menu.map((row) => {
            const visible = !!navUrl(doc, row);
            const active = openKey === row._key;
            return (
              <button
                key={row._key}
                type="button"
                className={
                  "navPreviewPill" +
                  (active ? " isActive" : "") +
                  (!visible ? " isHidden" : "")
                }
                onClick={() => setOpenKey(active ? null : row._key)}
              >
                {row.label || "Untitled"}
              </button>
            );
          })}
        </div>
      )}

      {menu.length > 5 && (
        <p className="quietHint">
          {menu.length} links — more than 5 may wrap on narrower desktop screens.
        </p>
      )}

      <div className="navList">
        {menu.map((row, i) => {
          const isOpen = openKey === row._key;
          const visible = !!navUrl(doc, row);
          return (
            <div
              className={"navItem" + (isOpen ? " isOpen" : "")}
              key={row._key}
            >
              <div className="navRow">
                <button
                  type="button"
                  className="navToggle"
                  aria-expanded={isOpen}
                  onClick={() => setOpenKey(isOpen ? null : row._key)}
                >
                  <span className="navMeta">
                    <span className="navLabel">
                      {row.label || "Untitled link"}
                    </span>
                    <span
                      className={"navDest" + (!visible ? " isHidden" : "")}
                    >
                      {!visible
                        ? "Hidden · " + destinationSummary(doc, row)
                        : destinationSummary(doc, row)}
                    </span>
                  </span>
                </button>
                <div className="navActions">
                  <button
                    type="button"
                    aria-label="Move link up"
                    title="Move link up"
                    disabled={!i}
                    onClick={() => move(i, -1)}
                  >
                    <ChevronUp size={16} />
                  </button>
                  <button
                    type="button"
                    aria-label="Move link down"
                    title="Move link down"
                    disabled={i === menu.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    <ChevronDown size={16} />
                  </button>
                  <button
                    type="button"
                    className={"navExpandBtn" + (isOpen ? " isOpen" : "")}
                    aria-label={isOpen ? "Close link details" : "Edit link"}
                    aria-expanded={isOpen}
                    onClick={() => setOpenKey(isOpen ? null : row._key)}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="navBody">
                  <label>
                    Menu label
                    <input
                      value={row.label}
                      placeholder="Link name"
                      onChange={(ev) => update(row, { label: ev.target.value })}
                    />
                  </label>
                  <label>
                    Destination
                    <select
                      value={row.target}
                      onChange={(ev) =>
                        update(row, { target: ev.target.value })
                      }
                    >
                      <optgroup label="Built-in pages">
                        <option value="home">Home</option>
                        <option value="watch">Watch</option>
                        <option value="privacy">Privacy policy</option>
                      </optgroup>
                      {(doc.pages || []).length > 0 && (
                        <optgroup label="Custom pages">
                          {(doc.pages || []).map((p) => (
                            <option key={p._key} value={p._key}>
                              {p.title}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      <optgroup label="Homepage sections">
                        {doc.sections.map((s) => (
                          <option key={s._key} value={s._key}>
                            {sectionOptionLabel(s)}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Other">
                        <option value="external">External link</option>
                        {!["home", "privacy", "watch", "external"].includes(
                          row.target,
                        ) &&
                          ![...doc.sections, ...(doc.pages || [])].some(
                            (s) => s._key === row.target,
                          ) && (
                            <option value={row.target}>Removed section</option>
                          )}
                      </optgroup>
                    </select>
                  </label>
                  {row.target === "external" && (
                    <label>
                      Website URL
                      <input
                        type="url"
                        placeholder="https://…"
                        value={row.url || ""}
                        onChange={(ev) => update(row, { url: ev.target.value })}
                      />
                    </label>
                  )}
                  {!visible && (
                    <p className="navHiddenNote">
                      Hidden on site until a valid destination is set.
                    </p>
                  )}
                  <div className="navBodyFoot">
                    <button
                      type="button"
                      className="navRemoveBtn"
                      onClick={() => {
                        edit({ menu: menu.filter((v) => v !== row) });
                        setOpenKey(null);
                      }}
                    >
                      <Trash2 size={14} />
                      Remove link
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
