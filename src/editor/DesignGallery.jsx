import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  ArrowRight,
  Check,
  ChevronDown,
  Copy,
  LayoutGrid,
  Monitor,
  PanelTop,
  Smartphone,
  Search,
  SlidersHorizontal,
  RotateCcw,
  Bookmark,
  X,
  CheckCheck,
  ArrowUp,
} from "lucide-react";
import { themes, initial, storageKey, visible } from "../lib/model";
import {
  groups,
  parts,
  partTitle,
  designs,
  choice,
  letters,
  designName,
  designKey,
  encodePicks,
  decodePicks,
  designPatch,
  picksFor,
  readPicks,
} from "../lib/variants";
import { SiteHeader, SiteFooter, SiteSection, surfaceProps } from "../site/Site";
import { Listening, useListening } from "../site/Listening";
import { Episode } from "../site/Podcast";
import { Watch } from "../site/Media";
import { episodeList } from "../lib/feed";
import {
  samples,
  previewSite,
  placeholders,
  sampleEpisode,
} from "../lib/designSamples";
import "../styles/gallery.css";

function loadBase(snapshot, connected) {
  if (connected) return snapshot || initial;
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || initial;
  } catch {
    return initial;
  }
}
const Preview = React.memo(function Preview({
  type,
  letter,
  site,
  sample,
  listener,
}) {
  const doc = {
    ...site,
    appearance: {
      ...site.appearance,
      variants: { ...site.appearance.variants, [type]: letter },
    },
  };
  if (type === "header") return <SiteHeader site={doc} />;
  if (type === "footer") return <SiteFooter site={doc} />;
  if (type === "watchPage") return <Watch site={doc} />;
  if (type === "episodePage") return <Episode site={doc} e={sampleEpisode} />;
  if (type === "player")
    return (
      <div className="player sampleDeck">
        {listener.renderDeck(
          listener.active || episodeList(site)[0],
          designName(type, letter).toLowerCase(),
          true,
        )}
      </div>
    );
  const prefix = type + "-" + letter;
  const s = {
    ...sample,
    variant: letter,
    _key: prefix,
    items: sample.items?.map((v, i) => ({ ...v, _key: prefix + "-" + i })),
  };
  return <SiteSection s={s} site={doc} play={listener.play} preview />;
});
const portable = () =>
  !!document.getElementById("library") && !!document.getElementById("gallery");
async function saveReview(code, show) {
  if (!decodePicks(code)) return;
  let html;
  const mount = '<div id="gallery" data-selection="' + code + '"></div>';
  if (!portable()) {
    try {
      const response = await fetch("/designs/review.html");
      const template = await response.text();
      if (!response.ok || !template.includes('<div id="gallery"></div>'))
        throw Error("Missing review file");
      html = template.replace('<div id="gallery"></div>', mount);
    } catch {
      show("Could not download. Copy the design code or try again.");
      return;
    }
  } else {
    // Copy only the original app and stylesheet, never the rendered UI or its inputs.
    html =
      '<!doctype html><html lang="en">' +
      document.head.outerHTML +
      "<body>" +
      mount +
      document.getElementById("library").outerHTML +
      "</body></html>";
  }
  const file = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  const link = document.createElement("a");
  link.href = file;
  link.download = "Poplitically Correct - review.html";
  link.click();
  setTimeout(() => URL.revokeObjectURL(file), 60000);
}
function Handoff({ picks, base, connected, close }) {
  const dialog = useRef(),
    copyTimer = useRef(null),
    [copied, show] = useState(""),
    [copiedKind, setCopiedKind] = useState("");
  const code = encodePicks(picks);
  const changed = parts.filter((k) => choice(base, k) !== picks.variants[k]);
  const url = new URL(location.href);
  url.hash = "";
  url.searchParams.set("set", code);
  async function copy(text, message, kind) {
    try {
      await navigator.clipboard.writeText(text);
      show(message);
      setCopiedKind(kind);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopiedKind(""), 2500);
    } catch {
      window.prompt("Copy the design selection", text);
    }
  }
  useEffect(() => {
    dialog.current.showModal();
    return () => clearTimeout(copyTimer.current);
  }, []);
  return (
    <dialog
      className="dg-dialog"
      ref={dialog}
      aria-label="Review selections"
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div>
        <button className="dg-icon" aria-label="Close review" onClick={close}>
          <X />
        </button>
        <span className="dg-kicker">Design selection</span>
        <h2>{themes[picks.theme][0]}</h2>
        <p>
          {changed.length
            ? changed.length +
              " layout " +
              (changed.length === 1 ? "change" : "changes") +
              " from the saved design."
            : "All layouts match the saved design."}{" "}
          Your choices set the defaults for each type. Individual section
          overrides stay in place.
        </p>
        {changed.length > 0 && (
          <ul>
            {changed.map((k) => (
              <li key={k}>
                <span>{partTitle(k)}</span>
                <b>{designName(k, picks.variants[k])}</b>
              </li>
            ))}
          </ul>
        )}
        <p>
          Review these choices in the editor, then apply them to a draft. Your
          copy, images and section order stay intact. Sample content stays here.
        </p>
        {portable() ? (
          <>
            <button
              className="dg-primary"
              onClick={() => saveReview(code, show)}
            >
              Download review copy
            </button>
            <p>
              Share this HTML file to start the walkthrough with your picks.
              Changes in the copy leave your picks intact.
            </p>
          </>
        ) : (
          <>
            <a
              className="dg-primary"
              href={
                (connected ? "/admin/website" : "/editor/") + "?designs=" + code
              }
              target="_blank"
              rel="noopener noreferrer"
            >
              Open in editor <ArrowUpRight size={18} />
            </a>
            <p>
              For a walkthrough, open a review copy. Changes in that tab stay
              separate from your picks. Download an HTML copy for another
              device.
            </p>
          </>
        )}
        <div className="dg-share">
          {!portable() && (
            <>
              <a href={url.href} target="_blank" rel="noopener noreferrer">
                Open review copy <ArrowUpRight />
              </a>
              <button onClick={() => saveReview(code, show)}>
                Download review copy
              </button>
              <button onClick={() => copy(url.href, "Link copied", "link")}>
                {copiedKind === "link" ? <Check /> : <Copy />}
                {copiedKind === "link" ? "Link copied!" : "Copy review link"}
              </button>
            </>
          )}
          <button onClick={() => copy(code, "Code copied", "code")}>
            {copiedKind === "code" ? <Check /> : <Copy />}
            {copiedKind === "code" ? "Code copied!" : "Copy design code"}
          </button>
        </div>
        <output>
          {copied ||
            "Send the review link or design code to share your picks."}
        </output>
      </div>
    </dialog>
  );
}
export default function DesignGallery({ snapshot, connected }) {
  const [base] = useState(() => loadBase(snapshot, connected));
  const [linked] = useState(() =>
    decodePicks(
      portable()
        ? document.getElementById("gallery").dataset.selection
        : new URLSearchParams(location.search).get("set"),
    ),
  );
  const [picks, setPicks] = useState(
    () => linked || readPicks() || picksFor(base),
  );
  const [mode, setMode] = useState("compare"),
    [phone, size] = useState(false),
    [essentialsOnly, setEssentialsOnly] = useState(false),
    [filter, search] = useState("");
  const [current, mark] = useState(
    parts.includes(location.hash.slice(1)) ? location.hash.slice(1) : parts[0],
  );
  const [dialog, review] = useState(false),
    [note, notify] = useState(""),
    [storage, store] = useState(true),
    [undo, remember] = useState([]);
  const timer = useRef(),
    top = useRef(),
    nav = useRef();
  const data = useMemo(samples, []);
  const site = useMemo(
    () => ({ ...base, ...designPatch(base, picks) }),
    [base, picks],
  );
  const example = useMemo(
    () => ({
      ...previewSite,
      theme: site.theme,
      appearance: { ...site.appearance, sticky: false, footerLinks: true },
    }),
    [site],
  );
  // Scrolling the module index and typing in search should not render all 90 previews.
  const playerSite = mode === "home" ? site : example;
  const session = useListening(true, {}, playerSite);
  const listener = useMemo(
    () => session,
    [
      playerSite,
      session.active,
      session.library,
      session.video,
      session.playing,
      session.speed,
      session.error,
    ],
  );
  const changes = parts.filter(
    (k) => choice(base, k) !== picks.variants[k],
  ).length;
  const list = parts.filter((k) =>
    [partTitle(k), ...designs[k]]
      .join(" ")
      .toLowerCase()
      .includes(filter.trim().toLowerCase()),
  );
  function message(text) {
    clearTimeout(timer.current);
    notify(text);
    timer.current = setTimeout(() => notify(""), 2800);
  }
  function apply(next, record = true) {
    if (record) remember((old) => [...old.slice(-49), picks]);
    setPicks(next);
    if (linked) {
      if (portable()) return;
      const url = new URL(location.href);
      url.searchParams.set("set", encodePicks(next));
      history.replaceState(null, "", url);
      return;
    }
    try {
      localStorage.setItem(designKey, encodePicks(next));
      store(true);
    } catch {
      store(false);
    }
  }
  function select(k, letter) {
    if (picks.variants[k] === letter) return;
    apply({ ...picks, variants: { ...picks.variants, [k]: letter } });
    message(partTitle(k) + " · " + designName(k, letter));
  }
  function jump(k) {
    const el = document.getElementById("part-" + k);
    if (el) {
      const offset = top.current.getBoundingClientRect().bottom + 18;
      window.scrollBy({
        top: el.getBoundingClientRect().top - offset,
        behavior: "instant",
      });
      mark(k);
    }
  }
  function go(k) {
    if (mode === "home") setMode("compare");
    if (essentialsOnly && !groups.Essentials.includes(k))
      setEssentialsOnly(false);
    history.replaceState(null, "", "#" + k);
    requestAnimationFrame(() => jump(k));
  }
  function changeMode(next, target = current) {
    setMode(next);
    if (next === "home") {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    requestAnimationFrame(() => jump(target));
  }
  function anchor(callback) {
    const el = document.getElementById("part-" + current);
    const y = el?.getBoundingClientRect().top;
    callback();
    if (el && window.scrollY > 10)
      requestAnimationFrame(() => {
        const diff = el.getBoundingClientRect().top - y;
        if (el.isConnected) window.scrollBy({ top: diff, behavior: "instant" });
      });
  }
  useEffect(() => {
    if (location.hash)
      requestAnimationFrame(() => jump(location.hash.slice(1)));
    return () => clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    if (mode === "home") return;
    let raf;
    const measure = () => {
      const edge = top.current.getBoundingClientRect().bottom + 55;
      let active = parts[0];
      for (const k of parts) {
        const row = document.getElementById("part-" + k);
        if (!row || row.getBoundingClientRect().top > edge) break;
        active = k;
      }
      if (
        window.scrollY + innerHeight >=
        document.documentElement.scrollHeight - 2
      )
        active = parts.at(-1);
      mark(active);
    };
    const scroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", scroll);
      cancelAnimationFrame(raf);
    };
  }, [mode]);
  useEffect(() => {
    const active = nav.current.querySelector('[aria-current="true"]');
    if (!active || filter) return;
    const box = active.getBoundingClientRect(),
      bounds = nav.current.getBoundingClientRect();
    if (box.top < bounds.top || box.bottom > bounds.bottom)
      nav.current.scrollTop += box.top - bounds.top - bounds.height / 2;
  }, [current, filter]);
  function handlePreview(e) {
    const a = e.target.closest("a");
    if (!a || a.hasAttribute("download") || e.defaultPrevented) return;
    if (a.hostname === "example.org" && a.pathname === "/design-preview") {
      e.preventDefault();
      message("Sample link · Set the destination in the editor.");
      return;
    }
    if (a.origin === location.origin && a.pathname === "/" && a.hash) {
      e.preventDefault();
      if (mode === "home")
        document.getElementById(a.hash.slice(1))?.scrollIntoView();
      else go(a.hash.slice(1));
      return;
    }
    if (portable() && a.getAttribute("href")?.startsWith("/")) {
      e.preventDefault();
      message("Open the website for this page.");
      return;
    }
    if (!a.target && a.protocol !== "mailto:") {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
  }
  const modes = [
    ["compare", "Compare", LayoutGrid],
    ["picks", "My picks", Bookmark],
    ["home", "Homepage", PanelTop],
  ];
  return (
    <div className="dg">
      <aside className="dg-aside">
        <a
          href={portable() ? "#header" : "/"}
          target={portable() ? undefined : "_blank"}
          onClick={
            portable()
              ? (e) => {
                  e.preventDefault();
                  go("header");
                }
              : undefined
          }
          rel="noreferrer"
        >
          <img
            src="/assets/PC Logo_Horizontal_RGB.png"
            alt="Poplitically Correct"
          />
        </a>
        <label className="dg-search">
          <Search size={17} />
          <input
            type="search"
            aria-label="Find a module"
            placeholder="Find a module"
            value={filter}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && list[0]) go(list[0]);
            }}
          />
        </label>
        <nav ref={nav} aria-label="Module index">
          {Object.entries(groups).map(([group, keys]) => {
            const matching = keys.filter((k) => list.includes(k));
            return (
              matching.length > 0 && (
                <div key={group}>
                  <h2>{group}</h2>
                  {matching.map((k) => (
                    <button
                      key={k}
                      aria-current={current === k && mode !== "home"}
                      onClick={() => go(k)}
                    >
                      <span>{partTitle(k)}</span>
                      <b>{picks.variants[k]}</b>
                    </button>
                  ))}
                </div>
              )
            );
          })}
          {!list.length && <p>No matching modules.</p>}
        </nav>
        <a
          className="dg-playerLink"
          href="#player"
          onClick={(e) => {
            e.preventDefault();
            go("player");
          }}
        >
          Audio player <ArrowUpRight size={16} />
        </a>
      </aside>
      <div className="dg-right">
        <div ref={top} className="dg-bar">
          {!portable() && (
            <a
              className="dg-backDash"
              href={connected ? "/admin/" : "/dashboard/"}
              title="Back to dashboard"
            >
              <ArrowLeft size={15} />
              <span>Dashboard</span>
            </a>
          )}
          <div className="dg-tabs">
            {modes.map(([v, label, Icon]) => (
              <button
                key={v}
                aria-pressed={mode === v}
                onClick={() => changeMode(v)}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </div>
          <div className="dg-filters">
            <label className="dg-choose dg-part">
              <select
                aria-label="Jump to module"
                value={current}
                onChange={(e) => go(e.target.value)}
              >
                {parts.map((k) => (
                  <option key={k} value={k}>
                    {partTitle(k)}
                  </option>
                ))}
              </select>
              <ChevronDown />
            </label>
            <label className="dg-choose">
              <i
                style={{
                  background: themes[picks.theme][1],
                  borderColor: themes[picks.theme][3],
                }}
              />
              <select
                aria-label="Preview theme"
                value={picks.theme}
                onChange={(e) =>
                  anchor(() => apply({ ...picks, theme: e.target.value }))
                }
              >
                {Object.entries(themes).map(([v, [name]]) => (
                  <option key={v} value={v}>
                    {name}
                  </option>
                ))}
              </select>
              <ChevronDown />
            </label>
            <div className="dg-tabs dg-size">
              {[false, true].map((n) => {
                const Icon = n ? Smartphone : Monitor;
                return (
                  <button
                    key={String(n)}
                    title={n ? "Phone" : "Desktop"}
                    aria-label={n ? "Phone" : "Desktop"}
                    aria-pressed={phone === n}
                    onClick={() => anchor(() => size(n))}
                  >
                    <Icon size={18} />
                  </button>
                );
              })}
            </div>
          </div>
          <button className="dg-primary" onClick={() => review(true)}>
            {portable() ? "Save picks" : "Use in editor"}{" "}
            <ArrowRight size={17} />
          </button>
        </div>
        <main className="dg-main">
          {linked && (
            <div className="dg-reviewBanner" role="status">
              <span>
                Review copy · Viewing a shared selection (your saved picks in
                this browser stay unchanged)
              </span>
            </div>
          )}
          <div className="dg-intro">
            <div>
              <span className="dg-kicker">
                {mode === "home"
                  ? "Preview only"
                  : (essentialsOnly ? groups.Essentials.length : parts.length) +
                    " sections  /  " +
                    (mode === "picks"
                      ? essentialsOnly
                        ? groups.Essentials.length
                        : parts.length
                      : (essentialsOnly
                          ? groups.Essentials.length
                          : parts.length) * 3) +
                    " designs"}
              </span>
              <h1>
                {mode === "home"
                  ? "Homepage preview"
                  : mode === "picks"
                    ? "My picks"
                    : "Design library"}
              </h1>
              <p>
                {mode === "home"
                  ? "Your active homepage sections with the selected styles."
                  : mode === "picks"
                    ? "Your current pick for each section. Switch to Compare to try other layouts."
                    : "Pick one layout per section (A is the original). Preview everything together in Homepage."}
              </p>
              {mode !== "home" && (
                <div
                  className="dg-scope"
                  role="group"
                  aria-label="Section scope"
                >
                  <button
                    type="button"
                    aria-pressed={!essentialsOnly}
                    onClick={() => setEssentialsOnly(false)}
                  >
                    All ({parts.length})
                  </button>
                  <button
                    type="button"
                    aria-pressed={essentialsOnly}
                    onClick={() => setEssentialsOnly(true)}
                  >
                    Essentials ({groups.Essentials.length})
                  </button>
                </div>
              )}
            </div>
            <div className="dg-actions">
              <div>
                {linked
                  ? "Review copy · Local picks unchanged"
                  : storage
                    ? "Choices saved in this browser"
                    : "Storage unavailable · Copy your code"}
              </div>
              <button
                disabled={!undo.length}
                onClick={() => {
                  apply(undo.at(-1), false);
                  remember(undo.slice(0, -1));
                }}
              >
                <RotateCcw size={14} />
                Undo
              </button>
              <button
                disabled={
                  linked
                    ? encodePicks(picks) === encodePicks(linked)
                    : !changes && site.theme === base.theme
                }
                onClick={() => {
                  apply(linked || picksFor(base));
                  message(
                    linked
                      ? "Restored starting picks"
                      : "Back to saved site styles · Undo to restore",
                  );
                }}
              >
                <SlidersHorizontal size={14} />
                Reset choices
              </button>
            </div>
          </div>
          <Listening.Provider value={listener}>
            <div
              className={phone ? "dg-content isPhone" : "dg-content"}
              onClick={handlePreview}
            >
              {mode === "home" ? (
                <div className="dg-home">
                  <div {...surfaceProps(site)}>
                    <div className="paper">
                      <SiteHeader site={site} />
                      <div className="homeSections">
                        {site.sections.filter(visible).map((s) => (
                          <SiteSection
                            key={s._key}
                            s={s}
                            site={site}
                            play={listener.play}
                            preview
                          />
                        ))}
                      </div>
                      <SiteFooter site={site} />
                    </div>
                  </div>
                </div>
              ) : (
                (essentialsOnly ? groups.Essentials : parts).map((k, i) => (
                  <section className="dg-partGroup" key={k} id={"part-" + k}>
                    <div className="dg-title">
                      <span>{String(i + 1).padStart(2, "0")}</span>
                      <h2>{partTitle(k)}</h2>
                      {placeholders.has(k) && <small>Sample content</small>}
                      {mode === "picks" && (
                        <button
                          aria-label={"Compare " + partTitle(k)}
                          onClick={() => changeMode("compare", k)}
                        >
                          Compare
                        </button>
                      )}
                    </div>
                    <div className="dg-list">
                      {letters
                        .filter(
                          (v) => mode === "compare" || v === picks.variants[k],
                        )
                        .map((v) => {
                          const selected = picks.variants[k] === v;
                          return (
                            <div
                              key={v}
                              className={
                                "dg-option" + (selected ? " chosen" : "")
                              }
                              data-option={v}
                            >
                              <div className="dg-optionBar">
                                <span>{v}</span>
                                <b>{designName(k, v)}</b>
                                <button
                                  aria-pressed={selected}
                                  aria-label={
                                    (selected ? "Selected " : "Choose ") +
                                    partTitle(k) +
                                    " " +
                                    v +
                                    " " +
                                    designName(k, v)
                                  }
                                  onClick={() => select(k, v)}
                                >
                                  {selected && <Check size={16} />}
                                  {selected ? "Selected" : "Choose"}
                                </button>
                              </div>
                              <div className="dg-frame">
                                <div {...surfaceProps(example)}>
                                  <div className="paper">
                                    <Preview
                                      type={k}
                                      letter={v}
                                      site={example}
                                      listener={listener}
                                      sample={data[k]}
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </section>
                ))
              )}
            </div>
            <div
              className={phone ? "dg-playback isPhone" : "dg-playback"}
              data-home={mode === "home" ? "true" : "false"}
              onClick={handlePreview}
            >
              <div {...surfaceProps(site)}>{listener.player}</div>
            </div>
          </Listening.Provider>
          <div className="dg-end">
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: "instant" })}
            >
              <ArrowUp size={16} />
              Back to top
            </button>
            <button className="dg-primary" onClick={() => review(true)}>
              {portable() ? "Save picks" : "Use in editor"}{" "}
              <ArrowRight size={17} />
            </button>
          </div>
        </main>
      </div>
      {dialog && (
        <Handoff
          base={base}
          picks={picks}
          connected={connected}
          close={() => review(false)}
        />
      )}
      <div aria-live="polite" className="dg-note">
        {note && (
          <span>
            <CheckCheck size={16} />
            {note}
          </span>
        )}
      </div>
    </div>
  );
}
