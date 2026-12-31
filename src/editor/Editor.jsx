import DesignEditor, { incomingCode, SectionLayout } from "./DesignEditor";
import { designName, layoutOf } from "../lib/variants";
import Appearance from "./Appearance";
import { duplicateSection, uid } from "../lib/model";
import {
  Dashboard,
  PodcastSettings,
  useSync,
  Review,
  PublishDialog,
} from "./Dashboard";
import { useRecovery, differences } from "../lib/recovery";
import { Redo2, History, Copy } from "lucide-react";
import { episodeList } from "../lib/feed";
import {
  EpisodeEditor,
  Pages,
  PageSettings,
  Navigation,
  managementIssue,
} from "./Management";
import { readRoute, pageUrl } from "../lib/navigation";
import { path, find } from "../lib/library";
import { catalog, newEntries, entryIssue } from "../lib/catalog";
import EntryEditor, { SectionPicker } from "./EntryEditor";
import { policyFor } from "../lib/policyDefaults";
import React, { useEffect, useState, useRef } from "react";
import {
  ArrowLeft,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Plus,
  Undo2,
  Trash2,
  Monitor,
  Smartphone,
  ExternalLink,
  Link2,
  FileText,
  Check,
  GripVertical,
  RotateCcw,
} from "lucide-react";
import {
  initial,
  modules,
  defaults,
  links,
  themes,
  storageKey,
  safe,
  visible,
  imageSrc,
} from "../lib/model";

import Site from "../site/Site";
import PreviewPip from "./PreviewPip";
import "../styles/editor.css";
function readLocal() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || initial;
  } catch {
    return initial;
  }
}
function problem(doc) {
  const platforms = Object.keys(links).map((key) => doc.links[key]);
  if (!platforms.some(safe))
    return {
      message: "Keep at least one listening or social link.",
      page: "links",
    };
  if (platforms.some((v) => v && !safe(v)))
    return {
      message: "Check the URLs in listening and social links.",
      page: "links",
    };
  if (!doc.sections.some(visible))
    return { message: "Show at least one section.", page: "home" };
  for (const p of doc.pages || [])
    if (!p.sections.some(visible))
      return {
        message: p.title + " needs a visible section.",
        page: "home",
        pageKey: p._key,
      };
  const checkSections = (sections, pKey = "") => {
    for (const s of sections) {
      if (s.hidden) continue;
      const label = modules[s._type][0];
      if ("title" in modules[s._type][1] && !s.title?.trim())
        return {
          message: label + " needs a heading.",
          page: s._key,
          pageKey: pKey,
        };
      if (catalog[s._type]) {
        if (!s.items.length)
          return {
            message: label + " needs at least one entry.",
            page: s._key,
            pageKey: pKey,
          };
        for (const [i, row] of s.items.entries()) {
          const issue = entryIssue(s._type, row);
          if (issue)
            return {
              message: label + " #" + (i + 1) + " — " + issue,
              page: s._key,
              pageKey: pKey,
            };
        }
      }
      if ((s.url || s._type === "newsletter" || s.button) && !safe(s.url))
        return {
          message:
            label + " needs a full link starting with https:// or http://.",
          page: s._key,
          pageKey: pKey,
        };
    }
  };
  const homeIssue = checkSections(doc.sections);
  if (homeIssue) return homeIssue;
  for (const p of doc.pages || []) {
    const pageIssue = checkSections(p.sections, p._key);
    if (pageIssue) return pageIssue;
  }
}
async function localImage(file) {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 760 / Math.max(bitmap.width, bitmap.height));
  canvas.width = bitmap.width * scale;
  canvas.height = bitmap.height * scale;
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/webp", 0.75);
}
const DESKTOP_W = 1280;
const DESKTOP_H = 800;
export default function Editor({ client, dashboard }) {
  const [mobile, resize] = useState(false);
  useEffect(() => {
    const query = matchMedia("(max-width:820px)");
    const update = () => resize(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const [redo, setRedo] = useState([]),
    [confirming, confirmPublish] = useState(false);
  const [doc, change] = useState(client ? null : readLocal),
    [saved, setSaved] = useState(doc),
    [history, record] = useState([]),
    [page, go] = useState(() =>
      incomingCode() ? "designs" : client || dashboard ? "dashboard" : "home",
    ),
    [phone, size] = useState(false),
    [message, tell] = useState(""),
    [busy, wait] = useState(false),
    [peek, preview] = useState(false),
    [pip, setPip] = useState("closed"),
    [pipFocus, setPipFocus] = useState(null),
    [modalPause, setModalPause] = useState(false),
    [fromPages, setFromPages] = useState(false);
  const prevPageRef = useRef("dashboard");
  const hidePip = modalPause || confirming;
  const updatePip = (next) => {
    setPip((prev) => {
      const value = typeof next === "function" ? next(prev) : next;
      if (prev === "closed" && value !== "closed") size(false);
      return value;
    });
  };
  const [pageKey, selectPage] = useState(""),
    [episodeId, selectEpisode] = useState(episodeList()[0].id);
  const activeCustom = doc?.pages?.find((p) => p._key === pageKey);
  const activeList = activeCustom?.sections || doc?.sections || [];
  const isSectionPage = activeList.some((s) => s._key === page);
  useEffect(() => {
    if (
      mobile &&
      (["home", "episodeEditor", "appearance", "designs"].includes(page) ||
        isSectionPage)
    )
      updatePip((v) => (v === "closed" || v === "tucked" ? "open" : v));
    else if (mobile && ["add", "revisions"].includes(page))
      setPip("closed");
    if (isSectionPage)
      setPipFocus((prev) => ({ target: page, seq: (prev?.seq || 0) + 1 }));
    else if (["home", "episodeEditor", "appearance", "designs"].includes(page))
      setPipFocus((prev) => ({ target: "__top__", seq: (prev?.seq || 0) + 1 }));
  }, [mobile, page, pageKey, isSectionPage]);
  const frame = useRef(),
    panel = useRef(),
    stage = useRef(),
    drag = useRef();
  const [stageBox, setStageBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      setStageBox((prev) =>
        prev.w === w && prev.h === h ? prev : { w, h },
      );
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [page === "dashboard", peek]);
  const scaledDesktop = !phone && stageBox.w > 0 && stageBox.w < 840;
  const desktopScale = scaledDesktop
    ? Math.min(
        Math.max(0, stageBox.w - 28) / DESKTOP_W,
        Math.max(0, stageBox.h - 112) / DESKTOP_H,
      )
    : 1;
  useEffect(() => {
    if (!client) return;
    let current = true;
    client
      .getDocument("website")
      .then((data) => {
        if (!current) return;
        change(data || initial);
        setSaved(data || null);
      })
      .catch(() =>
        tell("Could not load the website. Check your access and reload."),
      );
    return () => {
      current = false;
    };
  }, [client]);
  const dirty = doc !== saved;
  const recovery = useRecovery(
    client,
    doc,
    saved,
    dirty && (saved !== null || doc !== initial),
  );
  const feed = useSync(doc, edit);
  const locked = busy || feed.syncing;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (frame.current && !isSectionPage) frame.current.scrollTop = 0;
    if (panel.current) panel.current.scrollTop = 0;
  }, [page, pageKey, episodeId, isSectionPage]);
  if (!doc)
    return (
      <div className="builder">
        <div role="status" style={{ padding: 30 }}>
          {message || "Loading website…"}
          {message && <button onClick={() => location.reload()}>Reload</button>}
        </div>
      </div>
    );
  const activeTheme = doc?.theme;
  const custom = doc.pages?.find((p) => p._key === pageKey);
  const episodes = episodeList(doc);
  const episode = find(episodeId, doc) || episodes[0];
  const list = custom?.sections || doc.sections,
    item = list.find((s) => s._key === page);
  const baseline = (
    custom ? saved?.pages?.find((p) => p._key === pageKey) : saved
  )?.sections?.find((s) => s._key === page);
  function open(key) {
    selectPage("");
    setFromPages(false);
    preview(false);
    go(key);
    if (key === "dashboard")
      setPip((v) => (v === "open" || v === "full" ? "tucked" : v));
    if (key === "episodeEditor") selectEpisode(episodes[0].id);
    if (frame.current) frame.current.scrollTop = 0;
  }
  function restore(data, stay = false) {
    setRedo([]);
    record([...history.slice(-39), doc]);
    if (data === saved) recovery.dismiss();
    change(data);
    tell("");
    if (!stay) open("home");
  }
  function keepPage(nextDoc) {
    const nextCustom = nextDoc.pages?.find((p) => p._key === pageKey);
    const nextList = nextCustom?.sections || nextDoc.sections;
    const isSection = list.some((s) => s._key === page);
    if (isSection && !nextList.some((s) => s._key === page)) go("home");
  }
  function edit(patch) {
    setRedo([]);
    record([...history.slice(-39), doc]);
    if (custom && patch.sections)
      patch = {
        pages: doc.pages.map((p) =>
          p === custom ? { ...p, sections: patch.sections } : p,
        ),
      };
    change({ ...doc, ...patch });
    tell("");
  }
  function replace(key, patch) {
    if (list.find((s) => s._key === key)?.parked)
      patch = { ...patch, parked: false };
    edit({
      sections: list.map((s) => (s._key === key ? { ...s, ...patch } : s)),
    });
  }
  function focus(key) {
    setPipFocus((prev) => ({ target: key, seq: (prev?.seq || 0) + 1 }));
    requestAnimationFrame(() => {
      if (!frame.current) return;
      if (key === "__top__") {
        frame.current.scrollTop = 0;
        return;
      }
      const el =
        key === "__footer__"
          ? frame.current.querySelector("footer")
          : frame.current.querySelector("#" + CSS.escape(key));
      if (el) {
        const s = desktopScale || 1;
        const elRect = el.getBoundingClientRect();
        const cRect = frame.current.getBoundingClientRect();
        const elTop = frame.current.scrollTop + (elRect.top - cRect.top) / s;
        const elBottom = elTop + elRect.height / s;
        frame.current.scrollTop =
          elTop <= 180 || elBottom <= frame.current.clientHeight
            ? 0
            : Math.max(0, elTop - 20);
      }
    });
  }
  function focusType(type) {
    if (type === "header") return focus("__top__");
    if (type === "footer") return focus("__footer__");
    const match =
      doc.sections.find((s) => s._type === type && !s.hidden) ||
      doc.sections.find((s) => s._type === type);
    if (match) focus(match._key);
  }
  function move(from, to) {
    const sections = [...list];
    const [s] = sections.splice(from, 1);
    sections.splice(to, 0, s);
    edit({ sections });
    focus(s._key);
  }
  function add(type) {
    const s = {
      _type: type,
      _key: uid("s"),
      ...defaults[type],
      ...(catalog[type] ? { items: newEntries(type, episodes) } : {}),
    };
    edit({ sections: type === "announcement" ? [s, ...list] : [...list, s] });
    go(s._key);
    focus(s._key);
  }
  function enableSection(type) {
    const existing = doc.sections.find((s) => s._type === type && s.hidden);
    if (existing) {
      edit({
        sections: doc.sections.map((s) =>
          s === existing ? { ...s, hidden: false, parked: false } : s,
        ),
      });
      if (existing._type === "newsletter" && !safe(existing.url))
        go(existing._key);
      focus(existing._key);
      return;
    }
    const s = {
      _type: type,
      _key: uid("s"),
      ...defaults[type],
      ...(catalog[type] ? { items: newEntries(type, episodes) } : {}),
    };
    edit({
      sections:
        type === "announcement"
          ? [s, ...doc.sections]
          : [...doc.sections, s],
    });
    focus(s._key);
  }
  async function save(approved = false) {
    const pIssue = problem(doc);
    if (pIssue) {
      if (pIssue.pageKey !== undefined) selectPage(pIssue.pageKey);
      if (pIssue.page) go(pIssue.page);
      preview(false);
      return tell(pIssue.message);
    }
    const mgmt = managementIssue(doc);
    if (mgmt) {
      selectPage("");
      if (mgmt.episodeId) selectEpisode(mgmt.episodeId);
      go(mgmt.page);
      preview(false);
      return tell(mgmt.message);
    }
    if (client && !approved) {
      confirmPublish(true);
      return;
    }
    wait(true);
    try {
      let result = doc;
      if (client) {
        const { theme, sections, links } = doc;
        const fields = {
          privacy: policyFor(doc),
          pages: doc.pages || [],
          enhancements: doc.enhancements || [],
          menu: doc.menu ?? null,
          imports: doc.imports || [],
          appearance: doc.appearance || null,
          podcast: doc.podcast || null,
          theme,
          sections,
          links: { ...links, _type: "platformLinks" },
        };
        result = saved
          ? await client
              .patch("website")
              .ifRevisionId(saved._rev)
              .set(fields)
              .commit()
          : await client.create({
              _id: "website",
              _type: "podcastSite",
              ...fields,
            });
      } else {
        const serialized = JSON.stringify(doc);
        localStorage.setItem(storageKey, serialized);
        if (serialized.length > 3500000)
          tell("Saved (browser storage is nearly full — use smaller images).");
      }
      await recovery.committed(saved);
      setRedo([]);
      setSaved(result);
      change(result);
      record([]);
      if (client || JSON.stringify(result).length <= 3500000)
        tell(client ? "Published" : "Saved in this browser");
    } catch (e) {
      tell(
        client
          ? "Publish failed. Check permissions or reload if someone else edited this site."
          : "Browser storage full. Try smaller images.",
      );
    } finally {
      wait(false);
    }
  }
  async function upload(file, set = (image) => replace(page, { image })) {
    if (!file) return;
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 10000000
    )
      return tell("Choose a JPG, PNG or WebP under 10 MB.");
    wait(true);
    try {
      set(
        client
          ? (await client.assets.upload("image", file)).url
          : await localImage(file),
      );
    } catch {
      tell("Image could not be loaded. Try another file.");
    } finally {
      wait(false);
    }
  }
  function field([key, label]) {
    const value = item[key] ?? "",
      set = (v) => replace(page, { [key]: v });
    const common = {
      "data-property": key,
      value,
      onChange: (e) => set(e.target.value),
    };
    if (key === "image") {
      const defaultImage = defaults[item._type]?.image;
      const clearInput = (e) => {
        const input = e.currentTarget
          .closest(".imageField")
          ?.querySelector('input[type="file"]');
        if (input) input.value = "";
      };
      return (
        <div key={key} className="imageField">
          <label>
            {label}
            {imageSrc(value) && (
              <img className="fieldThumb" src={imageSrc(value)} alt="" />
            )}
            <input
              type="file"
              data-property="image"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => upload(e.target.files?.[0])}
            />
          </label>
          <div className="imageActions">
            {defaultImage && value !== defaultImage && (
              <button
                type="button"
                onClick={(e) => {
                  clearInput(e);
                  set(defaultImage);
                }}
              >
                <RotateCcw />
                {item._type === "hero"
                  ? "Use show artwork"
                  : "Use original image"}
              </button>
            )}
            {value && item._type !== "hero" && (
              <button
                type="button"
                className="remove"
                onClick={(e) => {
                  clearInput(e);
                  set("");
                }}
              >
                <Trash2 />
                Remove image
              </button>
            )}
          </div>
        </div>
      );
    }
    return (
      <label key={key}>
        {label}
        {key === "episode" ? (
          <select {...common}>
            <option value="">Always use newest</option>
            {episodes.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </select>
        ) : key === "count" ? (
          <select value={value} onChange={(e) => set(Number(e.target.value))}>
            {[2, 4, 6, 8, 12].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        ) : key === "body" || (key === "title" && item._type === "hero") ? (
          <textarea rows={key === "body" ? 5 : 2} {...common} />
        ) : (
          <input
            type={key === "expires" ? "date" : key === "url" ? "url" : "text"}
            {...common}
          />
        )}
      </label>
    );
  }
  return (
    <div className={"builder " + (peek ? "peeking" : "")}>
      <div className="edTop" role="region" aria-label="Editor controls">
        {page !== "dashboard" && (
          <button
            className="dashButton"
            aria-label="Dashboard"
            title="Back to dashboard"
            disabled={locked}
            onClick={() => open("dashboard")}
          >
            <ArrowLeft />
            <span>Dashboard</span>
          </button>
        )}
        <b>{client ? "Website" : "Local demo"}</b>
        <span
          role="status"
          className={message || dirty ? undefined : "isIdle"}
        >
          {message || (dirty ? recovery.status || "Unsaved changes" : "")}
        </span>
        {(page === "dashboard" || mobile) && (
          <button
            type="button"
            className="dashPreviewBtn"
            aria-pressed={!hidePip && pip !== "closed"}
            onClick={() => updatePip((v) => (v === "closed" ? "open" : "closed"))}
          >
            <Eye size={15} />
            Preview
          </button>
        )}
        {(page !== "dashboard" || history.length > 0 || redo.length > 0) && (
          <>
            <button
              aria-label="Undo"
              title="Undo"
              disabled={!history.length || locked}
              onClick={() => {
                const prev = history.at(-1);
                setRedo([...redo, doc]);
                if (prev === saved) recovery.dismiss();
                change(prev);
                record(history.slice(0, -1));
                tell("");
                keepPage(prev);
              }}
            >
              <Undo2 />
            </button>
            <button
              aria-label="Redo"
              title="Redo"
              disabled={!redo.length || locked}
              onClick={() => {
                const next = redo.at(-1);
                record([...history, doc]);
                change(next);
                setRedo(redo.slice(0, -1));
                tell("");
                keepPage(next);
              }}
            >
              <Redo2 />
            </button>
          </>
        )}
        <button
          className="historyBtn"
          aria-label="History"
          title="History"
          aria-pressed={page === "revisions"}
          disabled={locked}
          onClick={() => {
            if (page === "revisions") {
              go(prevPageRef.current || "dashboard");
            } else {
              prevPageRef.current = page;
              open("revisions");
            }
          }}
        >
          <History />
        </button>
        {page !== "dashboard" && (
          <a
            title="Open saved site"
            aria-label="Open saved site"
            href={
              page === "watchPreview"
                ? "/watch/"
                : page === "privacy"
                  ? "/privacy/"
                  : page === "episodeEditor"
                    ? path(episode)
                    : custom
                      ? pageUrl(custom)
                      : "/"
            }
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink />
          </a>
        )}
        <button
          className="save"
          disabled={locked || !dirty || !!recovery.backup}
          onClick={() => save()}
        >
          {busy ? "Saving…" : client ? "Publish" : "Save demo"}
        </button>
      </div>
      {confirming && (
        <PublishDialog
          doc={doc}
          saved={saved}
          close={() => confirmPublish(false)}
          submit={() => {
            confirmPublish(false);
            save(true);
          }}
        />
      )}
      {recovery.backup && (
        <div className="restoreBar" role="region" aria-label="Draft recovery">
          <span>
            Unsaved draft from{" "}
            {new Date(recovery.backup.time).toLocaleTimeString([], {
              hour: "numeric",
              minute: "2-digit",
            })}
            {(() => {
              const diffs = differences(saved, recovery.backup.doc);
              return diffs.length
                ? " · " +
                    diffs.slice(0, 2).join(", ") +
                    (diffs.length > 2 ? ` (+${diffs.length - 2})` : "")
                : "";
            })()}
            {" — recover or discard to continue."}
          </span>
          <div className="restoreActions">
            <button
              className="restorePrimary"
              disabled={locked}
              onClick={() => {
                restore(recovery.backup.doc, page === "designs");
                recovery.dismiss();
              }}
            >
              Recover draft
            </button>
            <button className="restoreGhost" onClick={recovery.dismiss}>
              Discard draft
            </button>
          </div>
        </div>
      )}
      {page === "dashboard" ? (
        <Dashboard
          doc={doc}
          open={open}
          busy={locked || !!recovery.backup}
          blocked={!!recovery.backup}
          {...feed}
        />
      ) : (
        <div className={"workspace" + (mobile && pip === "open" ? " pipPad" : "")}>
          <div
            role={mobile && !peek ? "main" : "region"}
            aria-label="Website editor"
            style={{ display: "contents" }}
          >
            <fieldset
              ref={panel}
              disabled={locked || !!recovery.backup}
              className="edPanel"
              key={page}
            >
              {mobile && !peek && (
                <h1 className="visuallyHidden">Website editor</h1>
              )}
              {message &&
                !message.startsWith("Saved") &&
                message !== "Published" && (
                  <div className="panelAlert" role="alert">
                    {message}
                  </div>
                )}
              {(item || page === "add") && (
                <button className="backLink" onClick={() => go("home")}>
                  <ArrowLeft size={14} /> {custom ? custom.title : "Homepage"}
                </button>
              )}
              {page === "home" ? (
                <>
                  {custom ? (
                    <PageSettings
                      doc={doc}
                      edit={edit}
                      p={custom}
                      choose={(key) => {
                        selectPage(key);
                        go("home");
                      }}
                      back={() => {
                        selectPage("");
                        go("pages");
                      }}
                    />
                  ) : (
                    <>
                      {fromPages && (
                        <button
                          className="backLink"
                          onClick={() => {
                            setFromPages(false);
                            go("pages");
                          }}
                        >
                          <ArrowLeft size={14} /> Pages
                        </button>
                      )}
                      <div className="panelHeadRow">
                        <h2>Homepage</h2>
                        <button className="addInline" onClick={() => go("add")}>
                          <Plus size={15} /> Add section
                        </button>
                      </div>
                    </>
                  )}
                  {custom && <h2>Page sections</h2>}
                  <div className="sectionCard">
                    {list.map((s, i) => {
                      const styleName = designName(s._type, layoutOf(doc, s));
                      const hasDup =
                        list.filter((other) => other._type === s._type).length >
                        1;
                      const detail = [
                        s.hidden ? "Hidden" : null,
                        styleName,
                        hasDup ? s.title || s.label : null,
                      ]
                        .filter(Boolean)
                        .join(" · ");
                      return (
                        <div
                          className={"mod" + (s.hidden ? " muted" : "")}
                          key={s._key}
                          draggable
                          onDragStart={() => (drag.current = i)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => {
                            if (drag.current != null) move(drag.current, i);
                            drag.current = null;
                          }}
                          onDragEnd={() => (drag.current = null)}
                        >
                          <GripVertical className="dragGrip" size={16} />
                          <button
                            type="button"
                            className="grow"
                            onClick={() => {
                              go(s._key);
                              focus(s._key);
                            }}
                          >
                            <span className="modMeta">
                              <span className="modTitle">
                                {modules[s._type][0]}
                              </span>
                              <span className="modSub">{detail}</span>
                            </span>
                          </button>
                          <div className="modActions">
                            <button
                              type="button"
                              title="Move up"
                              aria-label="Move up"
                              disabled={!i}
                              onClick={() => move(i, i - 1)}
                            >
                              <ChevronUp size={16} />
                            </button>
                            <button
                              type="button"
                              title="Move down"
                              aria-label="Move down"
                              disabled={i === list.length - 1}
                              onClick={() => move(i, i + 1)}
                            >
                              <ChevronDown size={16} />
                            </button>
                            <button
                              type="button"
                              title={s.hidden ? "Show section" : "Hide section"}
                              aria-label={
                                s.hidden ? "Show section" : "Hide section"
                              }
                              onClick={() => {
                                replace(s._key, { hidden: !s.hidden });
                                if (
                                  s.hidden &&
                                  s._type === "newsletter" &&
                                  !safe(s.url)
                                )
                                  go(s._key);
                                focus(s._key);
                              }}
                            >
                              {s.hidden ? (
                                <EyeOff size={16} />
                              ) : (
                                <Eye size={16} />
                              )}
                            </button>
                            <button
                              type="button"
                              className="modEditBtn"
                              aria-label={"Edit " + modules[s._type][0]}
                              onClick={() => {
                                go(s._key);
                                focus(s._key);
                              }}
                            >
                              Edit
                              <ChevronRight size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {custom && (
                    <button className="add" onClick={() => go("add")}>
                      <Plus /> Add section
                    </button>
                  )}
                </>
              ) : page === "designs" ? (
                <DesignEditor
                  doc={doc}
                  edit={edit}
                  done={() => open("home")}
                  blocked={!!recovery.backup}
                  onFocusType={focusType}
                  onEnableSection={enableSection}
                  tabBar={
                    <div className="hubTabs" role="tablist" aria-label="Design">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={false}
                        onClick={() => go("appearance")}
                      >
                        Style
                      </button>
                      <button type="button" role="tab" aria-selected={true}>
                        Sections
                      </button>
                    </div>
                  }
                />
              ) : page === "watchPreview" ? (
                <>
                  <h2>Watch</h2>
                  <p>
                    Choose an episode in the preview to edit its video link.
                  </p>
                </>
              ) : page === "revisions" ? (
                <Review
                  doc={doc}
                  saved={saved}
                  versions={recovery.versions}
                  restore={restore}
                  client={client}
                  back={() => go(prevPageRef.current || "dashboard")}
                />
              ) : page === "appearance" ? (
                <Appearance
                  doc={doc}
                  edit={edit}
                  upload={upload}
                  tabBar={
                    <div className="hubTabs" role="tablist" aria-label="Design">
                      <button type="button" role="tab" aria-selected={true}>
                        Style
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={false}
                        onClick={() => go("designs")}
                      >
                        Sections
                      </button>
                    </div>
                  }
                />
              ) : page === "podcastSettings" ? (
                <PodcastSettings doc={doc} edit={edit} {...feed} />
              ) : page === "episodeEditor" ? (
                <EpisodeEditor
                  doc={doc}
                  edit={edit}
                  e={episode}
                  select={selectEpisode}
                  upload={upload}
                  onModalChange={setModalPause}
                />
              ) : page === "pages" ? (
                <Pages
                  doc={doc}
                  edit={edit}
                  openPage={(target) => {
                    selectPage("");
                    setFromPages(true);
                    go(target);
                  }}
                  choose={(key) => {
                    selectPage(key);
                    go("home");
                  }}
                  tabBar={
                    <div
                      className="hubTabs"
                      role="tablist"
                      aria-label="Pages and menu"
                    >
                      <button type="button" role="tab" aria-selected={true}>
                        Pages
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={false}
                        onClick={() => go("navigation")}
                      >
                        Header menu
                      </button>
                    </div>
                  }
                />
              ) : page === "navigation" ? (
                <Navigation
                  doc={doc}
                  edit={edit}
                  tabBar={
                    <div
                      className="hubTabs"
                      role="tablist"
                      aria-label="Pages and menu"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={false}
                        onClick={() => go("pages")}
                      >
                        Pages
                      </button>
                      <button type="button" role="tab" aria-selected={true}>
                        Header menu
                      </button>
                    </div>
                  }
                />
              ) : page === "add" ? (
                <SectionPicker add={add} />
              ) : page === "links" ? (
                <>
                  <h2>Listening & social links</h2>
                  <p>Leave a field empty to hide that link.</p>
                  {Object.entries(links).map(([k, label]) => (
                    <label key={k}>
                      {label}
                      <input
                        type="url"
                        value={doc.links[k] || ""}
                        onChange={(e) =>
                          edit({ links: { ...doc.links, [k]: e.target.value } })
                        }
                      />
                    </label>
                  ))}
                </>
              ) : (
                <>
                  <h2>{modules[item._type][0]}</h2>
                  <div className="entryActions">
                    <button
                      onClick={() => {
                        const copy = duplicateSection(item);
                        const sections = [...list];
                        sections.splice(list.indexOf(item) + 1, 0, copy);
                        edit({ sections });
                        go(copy._key);
                        focus(copy._key);
                      }}
                    >
                      <Copy />
                      Duplicate section
                    </button>
                    {baseline && (
                      <button
                        disabled={
                          JSON.stringify(item) === JSON.stringify(baseline)
                        }
                        onClick={() =>
                          edit({
                            sections: list.map((s) =>
                              s === item ? baseline : s,
                            ),
                          })
                        }
                      >
                        <RotateCcw />
                        Revert section
                      </button>
                    )}
                  </div>
                  <div className="switchCard sectionToggleCard">
                    <label className="switchRow">
                      <span>Show this section</span>
                      <span
                        className={
                          "iosSwitch" + (!item.hidden ? " isOn" : "")
                        }
                      >
                        <input
                          type="checkbox"
                          checked={!item.hidden}
                          onChange={() => {
                            replace(page, { hidden: !item.hidden });
                            focus(page);
                          }}
                        />
                        <span className="iosSwitchThumb" aria-hidden="true" />
                      </span>
                    </label>
                  </div>
                  <SectionLayout
                    item={item}
                    doc={doc}
                    set={(variant) => {
                      replace(page, { variant });
                      focus(page);
                    }}
                  />
                  {item._type === "newsletter" && (
                    <p role={!item.hidden && !safe(item.url) ? "alert" : undefined}>
                      {!item.hidden && !safe(item.url)
                        ? "Hidden on the live site until you enter a signup URL starting with https://."
                        : "Add your newsletter provider’s signup link to display this section."}
                    </p>
                  )}
                  {item.image && item._type !== "hero" && (
                    <label>
                      <input
                        type="checkbox"
                        checked={!!item.flipped}
                        onChange={() =>
                          replace(page, { flipped: !item.flipped })
                        }
                      />{" "}
                      Place image on the right
                    </label>
                  )}
                  {item.expires && !item.hidden && !visible(item) && (
                    <p>This announcement has expired.</p>
                  )}
                  {Object.entries(modules[item._type][1]).map(field)}
                  {catalog[item._type] && (
                    <EntryEditor
                      episodes={episodes}
                      section={item}
                      update={(items) => replace(page, { items })}
                      upload={upload}
                      focus={focus}
                    />
                  )}
                  <button className="add" onClick={() => go("home")}>
                    <Check /> Done
                  </button>
                  <button
                    className="full remove"
                    onClick={() => {
                      if (confirm("Remove this section?")) {
                        edit({ sections: list.filter((s) => s !== item) });
                        go("home");
                      }
                    }}
                  >
                    <Trash2 /> Remove section
                  </button>
                </>
              )}
            </fieldset>
          </div>
          <div className="edStage">
            <div className="edModes" role="region" aria-label="Preview size">
              {[false, true].map((v) => (
                <button
                  key={String(v)}
                  aria-pressed={phone === v}
                  onClick={() => size(v)}
                >
                  {v ? <Smartphone /> : <Monitor />}
                  {v ? "Phone" : "Desktop"}
                </button>
              ))}
            </div>
            <div
              ref={stage}
              className={"edViewport" + (scaledDesktop ? " scaled" : "")}
            >
              <div
                className={scaledDesktop ? "edDesktopShell" : "edFrameWrap"}
                style={
                  scaledDesktop
                    ? {
                        width: Math.round(DESKTOP_W * desktopScale),
                      }
                    : undefined
                }
              >
                {scaledDesktop && (
                  <div className="edChromeBar" aria-hidden="true">
                    <span className="edChromeDots">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span className="edChromeUrl">popliticallycorrect.com</span>
                    <span className="edChromeSpacer" />
                  </div>
                )}
                <div
                  className={scaledDesktop ? "edDesktopScreen" : "edFrameInner"}
                  style={
                    scaledDesktop
                      ? {
                          width: Math.round(DESKTOP_W * desktopScale),
                          height: Math.round(DESKTOP_H * desktopScale),
                        }
                      : undefined
                  }
                >
                  <div
                    ref={frame}
                    className={"edFrame" + (scaledDesktop ? " scaled" : "")}
                    style={
                      scaledDesktop
                        ? {
                            width: DESKTOP_W,
                            height: DESKTOP_H,
                            transform: `scale(${desktopScale})`,
                          }
                        : { maxWidth: phone ? 390 : "100%" }
                    }
              onClick={(e) => {
                if (locked || recovery.backup) {
                  e.preventDefault();
                  return;
                }
                const a = e.target.closest("a");
                const section = e.target.closest("main > section[id]");
                if (
                  section &&
                  !e.target.closest(
                    "a,button,input,select,summary,label,dialog,iframe",
                  )
                ) {
                  const key = section.id;
                  const tile = e.target.closest(".tile[id]")?.id;
                  const cover = e.target
                    .closest(".episodeCover")
                    ?.parentElement?.querySelector("a[href]");
                  if (cover) {
                    const id = readRoute(new URL(cover.href))?.id;
                    if (id) {
                      open("episodeEditor");
                      selectEpisode(id);
                      return;
                    }
                  }

                  const prop = e.target.closest("h1,h2")
                    ? "title"
                    : e.target.closest("p")
                      ? "body"
                      : e.target.closest("img")
                        ? "image"
                        : "label";
                  go(key);
                  preview(false);
                  requestAnimationFrame(() => {
                    const panel = frame.current
                      ?.closest(".workspace")
                      ?.querySelector(".edPanel");
                    if (!panel) return;
                    if (tile) {
                      const entry = panel.querySelector(
                        '[data-entry="' + CSS.escape(tile) + '"]',
                      );
                      entry
                        ?.querySelector('button[aria-expanded="false"]')
                        ?.click();
                      requestAnimationFrame(() =>
                        (
                          entry?.querySelector(
                            '[data-property="' +
                              (prop === "label" ? "name" : prop) +
                              '"]',
                          ) || entry?.querySelector("input,select,textarea")
                        )?.focus(),
                      );
                    } else {
                      panel
                        .querySelector('[data-property="' + prop + '"]')
                        ?.focus();
                    }
                  });
                }
                if (a) {
                  if (a.hasAttribute("download") || a.protocol === "mailto:")
                    return;
                  e.preventDefault();
                  const route = readRoute(new URL(a.href));
                  if (!route) {
                    window.open(a.href, "_blank", "noopener");
                    return;
                  }
                  selectPage(
                    doc.pages?.find((p) => p.slug === route.slug)?._key || "",
                  );
                  if (route.watch) {
                    go("watchPreview");
                    frame.current.scrollTop = 0;
                    return;
                  }
                  if (route.id) {
                    selectEpisode(route.id);
                    preview(false);
                  }
                  go(
                    route.id
                      ? "episodeEditor"
                      : route.privacy
                        ? "privacy"
                        : "home",
                  );
                  if (route.hash) focus(route.hash.slice(1));
                  else frame.current.scrollTop = 0;
                }
              }}
            >
              <Site
                config={doc}
                watch={page === "watchPreview"}
                privacy={page === "privacy"}
                slug={custom?.slug}
                id={page === "episodeEditor" ? episode.id : undefined}
              />
                  </div>
                </div>
              </div>
              {scaledDesktop && !locked && !recovery.backup && (
                <div
                  className="edThemeDock"
                  role="region"
                  aria-label="Quick theme preview"
                >
                  {Object.entries(themes).map(([k, [title, bg, , accent]]) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={activeTheme === k}
                      onClick={() => edit({ theme: k })}
                    >
                      <span
                        className="edThemeDot"
                        style={{
                          background: bg,
                          boxShadow: `inset 0 0 0 3px ${accent}`,
                        }}
                      />
                      {title}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {(page === "dashboard" || mobile) && (
        <PreviewPip
          doc={doc}
          mode={hidePip ? "closed" : pip}
          setMode={updatePip}
          phone={phone}
          setPhone={size}
          watch={page === "watchPreview"}
          privacy={page === "privacy"}
          slug={custom?.slug}
          id={page === "episodeEditor" ? episode.id : undefined}
          focusTarget={pipFocus}
        />
      )}
    </div>
  );
}
