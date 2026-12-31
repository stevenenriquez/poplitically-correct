import React, { useState, useRef, useEffect } from "react";
import {
  AudioLines,
  Film,
  Layers,
  ArrowUpRight,
  RefreshCw,
  PanelTop,
  Files,
  Paintbrush,
  History,
  Radio,
  CheckCircle,
  ArrowRight,
  ChevronRight,
} from "lucide-react";
import { episodeList, checkFeed, feedUrl } from "../lib/feed";
import { date, season, extraFor } from "../lib/library";
import { mediaFor } from "../site/Media";
import { themes, imageSrc, links, initial, safe } from "../lib/model";
import { differences } from "../lib/recovery";
import "../styles/admin.css";

export function Dashboard({
  doc,
  open,
  busy,
  blocked,
  syncing,
  sync,
  feedback,
}) {
  const episodes = episodeList(doc),
    latest = episodes[0];
  const controls = [
    ["home", "Homepage", "Sections & copy", PanelTop],
    ["episodeEditor", "Episodes", "Artwork, chapters, video", AudioLines],
    ["appearance", "Design", "Themes, colors, layouts", Paintbrush],
    ["pages", "Pages & Menu", "Extra pages & nav", Files],
    ["podcastSettings", "Show & Links", "RSS & social links", Radio],
  ];
  return (
    <div className="dashboard" role="main">
      <div className="dashWrap">
        <header role="presentation">
          <div>
            <small>POPLITICALLY CORRECT</small>
            <h1>Welcome back</h1>
          </div>
          <a href="/" target="_blank" rel="noreferrer">
            View live <ArrowUpRight size={15} />
          </a>
        </header>
        <div className="metrics">
          {[
            [episodes.length, "Episodes"],
            [episodes.filter((e) => mediaFor(doc, e)).length, "Videos"],
            [new Set(episodes.map(season).filter(Boolean)).size, "Seasons"],
          ].map(([count, name]) => (
            <div key={name}>
              <strong>{count}</strong>
              <span>{name}</span>
            </div>
          ))}
        </div>
        <div className="dashGrid">
          <div className="dashCard">
            <h2>Quick actions</h2>
            {controls.map(([key, title, desc, Icon]) => (
              <button key={title} disabled={busy} onClick={() => open(key)}>
                <span className="dashActionIcon">
                  <Icon size={18} />
                </span>
                <span className="dashActionCopy">
                  <b>{title}</b>
                  <em>{desc}</em>
                </span>
                <ChevronRight className="dashChevron" size={18} />
              </button>
            ))}
          </div>
          <div>
            <div className="dashLatest">
              <img
                src={
                  imageSrc(extraFor(doc, latest)?.image) ||
                  mediaFor(doc, latest)?.image ||
                  imageSrc(
                    doc.sections?.find((s) => s._type === "hero")?.image,
                  ) ||
                  "/assets/cover.jpg"
                }
                alt=""
              />
              <div>
                <small>Latest episode · {date(latest)}</small>
                <h2>{latest.title}</h2>
                <div className="dashLatestActions">
                  <button
                    disabled={busy}
                    onClick={() => open("episodeEditor")}
                  >
                    Edit episode <ArrowRight />
                  </button>
                  <button
                    disabled={busy || syncing}
                    onClick={sync}
                    className="dashSyncBtn"
                  >
                    <RefreshCw />
                    {syncing ? "Checking…" : "Sync feed"}
                  </button>
                </div>
                {feedback && (
                  <p className="dashFeedback" aria-live="polite">
                    {feedback}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
export function PodcastSettings({ doc, edit, sync, syncing, feedback }) {
  const opts = doc.podcast || {};
  return (
    <div className="showPage">
      <h2>Show &amp; Links</h2>

      <div className="feedCard">
        <div className="feedCardRow">
          <div className="feedMeta">
            <span className="feedTitle">Spotify for Creators</span>
            <a
              className="feedLink"
              href={feedUrl}
              target="_blank"
              rel="noreferrer"
            >
              RSS feed <ArrowUpRight size={13} />
            </a>
          </div>
          <button
            type="button"
            className="feedSyncBtn"
            disabled={syncing}
            onClick={sync}
          >
            <RefreshCw size={14} className={syncing ? "spinIcon" : undefined} />
            {syncing ? "Checking…" : "Sync"}
          </button>
        </div>
        {feedback && (
          <p className="feedFeedback" aria-live="polite">
            {feedback}
          </p>
        )}
      </div>

      <div className="showSection">
        <h3>Player &amp; display</h3>
        <div className="switchCard">
          {Object.entries({
            detect: "Auto-match Spotify videos",
            explicit: "Show explicit labels",
            numbers: "Show episode numbers",
            favorites: "Enable favorites",
            resume: "Remember listening progress",
          }).map(([key, label]) => {
            const on = opts[key] !== false;
            return (
              <label key={key} className="switchRow">
                <span>{label}</span>
                <span className={"iosSwitch" + (on ? " isOn" : "")}>
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={(e) =>
                      edit({
                        podcast: {
                          ...opts,
                          _type: "podcastOptions",
                          [key]: e.target.checked,
                        },
                      })
                    }
                  />
                  <span className="iosSwitchThumb" aria-hidden="true" />
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="showSection">
        <div className="showSecHead">
          <h3>Listening &amp; social links</h3>
          <span>Leave blank to hide</span>
        </div>
        <div className="linksCard">
          {Object.entries(links).map(([k, label]) => {
            const connected = !!safe(doc.links[k]);
            return (
              <label key={k} className="linkRow">
                <span className="linkRowHead">
                  <span
                    className={"linkDot" + (connected ? " isLive" : "")}
                    aria-hidden="true"
                  />
                  {label}
                </span>
                <input
                  type="url"
                  placeholder="https://…"
                  value={doc.links[k] || ""}
                  onChange={(e) =>
                    edit({ links: { ...doc.links, [k]: e.target.value } })
                  }
                />
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
export function useSync(doc, edit) {
  const [syncing, wait] = useState(false),
    [feedback, tell] = useState("");
  async function sync() {
    wait(true);
    try {
      const imports = await checkFeed(doc);
      if (JSON.stringify(imports) !== JSON.stringify(doc.imports || []))
        edit({ imports });
      tell(
        imports.length
          ? imports.length + " new episodes found — Save to go live."
          : "Up to date. No new episodes found.",
      );
    } catch {
      tell("The feed did not respond. Try again in a moment.");
    } finally {
      wait(false);
    }
  }
  return { sync, syncing, feedback };
}
function formatStamp(time) {
  const d = new Date(time);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const t = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (sameDay) return `Today, ${t}`;
  return `${d.toLocaleDateString([], { month: "short", day: "numeric" })}, ${t}`;
}

export function Review({ doc, saved, versions, restore, client, back }) {
  const changes = differences(saved, doc);
  return (
    <div className="histPage">
      <div className="panelHeadRow">
        <h2>History</h2>
        {back && (
          <button type="button" className="histCloseBtn" onClick={back}>
            Done
          </button>
        )}
      </div>

      <div className="histCard">
        <div className="histCardHead">
          <span>Changes since {client ? "publishing" : "saving"}</span>
          <span
            className={"histBadge" + (changes.length ? " isDirty" : " isClean")}
          >
            {changes.length ? (
              `${changes.length} unsaved`
            ) : (
              <>
                <CheckCircle size={12} /> All saved
              </>
            )}
          </span>
        </div>
        {changes.length > 0 && (
          <>
            <ul className="histChanges">
              {changes.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
            {saved && (
              <div className="histCardFoot">
                <button
                  type="button"
                  className="histDiscardBtn"
                  onClick={() => restore(saved)}
                >
                  Discard unsaved changes
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <div className="histCard">
        <div className="histCardHead">
          <span>Previous saves</span>
          <span className="histMeta">Up to 8</span>
        </div>
        {!versions.length ? (
          <p className="histEmpty">Snapshots appear here after you save.</p>
        ) : (
          <div className="histList">
            {versions.map((v) => (
              <div className="histRow" key={v.time}>
                <div className="histRowMeta">
                  <span className="histRowTime">{formatStamp(v.time)}</span>
                  <span className="histRowSub">
                    {themes[v.doc.theme]?.[0] || "Custom"}
                  </span>
                </div>
                <button
                  type="button"
                  className="histRestoreBtn"
                  onClick={() => restore(v.doc)}
                >
                  Restore
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {!client && (
        <button
          type="button"
          className="histResetBtn"
          onClick={() => {
            if (
              confirm("Reset to the starter demo? Save demo to keep it.")
            )
              restore(initial);
          }}
        >
          Reset to starter demo
        </button>
      )}
    </div>
  );
}
export function PublishDialog({ doc, saved, close, submit }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog ref={ref} className="publishDialog" onCancel={close}>
      <h2>Publish these changes?</h2>
      <ul>
        {differences(saved, doc).map((v, i) => (
          <li key={i}>{v}</li>
        ))}
      </ul>
      <p>This updates the public website.</p>
      <button onClick={close}>Keep editing</button>
      <button onClick={submit}>Publish website</button>
    </dialog>
  );
}
