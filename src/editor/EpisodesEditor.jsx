import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Plus,
  Trash2,
  Search,
  Check,
  X,
} from "lucide-react";
import { imageSrc, uid } from "../lib/model";
import { episodeList } from "../lib/feed";
import {
  chapters,
  sources,
  extraFor,
  topics,
  date,
  season,
} from "../lib/library";
import { mediaFor } from "../site/Media";

const key = () => uid("k");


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
