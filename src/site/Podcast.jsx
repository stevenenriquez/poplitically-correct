import { choice } from "../lib/variants";
import ListenOn from "./ListenOn";
import { episodeTitle } from "../lib/library";
import { episodeList } from "../lib/feed";
import React, { useState, useContext, useEffect, useRef } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Search,
  ChevronDown,
  Share2,
  Play,
  Film,
  ExternalLink,
  Check,
} from "lucide-react";

import { Listening, Resume } from "./Listening";
import {
  path,
  date,
  time,
  season,
  topics,
  extraFor,
  chapters,
  sources,
  related,
} from "../lib/library";
import { imageSrc, visible } from "../lib/model";
import { linkFor, videoId } from "../lib/catalog";
import { Video, Cover, mediaFor } from "./Media";
export function Archive({ s, site }) {
  const episodes = episodeList(site);
  const { play, library, favorite } = useContext(Listening);
  const [q, query] = useState(""),
    [limit, set] = useState(0),
    [series, choose] = useState(""),
    [tag, filter] = useState(() => {
      if (typeof window === "undefined") return "";
      return new URLSearchParams(window.location.search).get("topic") || "";
    }),
    [tab, switchTab] = useState("All");
  const list = episodes.filter(
    (e) =>
      (!series || season(e) === series) &&
      (!tag || topics(site, e).includes(tag)) &&
      (tab === "All" ||
        (tab === "Favorites" ? library[e.id]?.liked : library[e.id]?.recent)) &&
      [e.title, e.notes, extraFor(site, e).transcript, extraFor(site, e).intro]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  if (tab === "Recent")
    list.sort((a, b) => library[b.id].recent - library[a.id].recent);
  const end = limit || s.count || 4;
  return (
    <div className="pc-wrap archive">
      <div className="row">
        <h2>{s.title}</h2>
        <label className="search">
          <Search size={18} />
          <input
            aria-label="Search episodes"
            type="search"
            placeholder="Search episodes"
            value={q}
            onChange={(e) => {
              query(e.target.value);
              set(0);
            }}
          />
        </label>
      </div>
      <div className="filters">
        {[
          "All",
          ...(site.podcast?.favorites === false ? [] : ["Favorites"]),
          ...(site.podcast?.resume === false ? [] : ["Recent"]),
        ].map((v) => (
          <button
            key={v}
            aria-pressed={tab === v}
            onClick={() => {
              switchTab(v);
              set(0);
            }}
          >
            {v}
          </button>
        ))}
        <select
          aria-label="Season"
          value={series}
          onChange={(e) => {
            choose(e.target.value);
            set(0);
          }}
        >
          <option value="">All seasons</option>
          {[...new Set(episodes.map(season).filter(Boolean))].map((v) => (
            <option value={v} key={v}>
              Season {v}
            </option>
          ))}
        </select>
        <select
          aria-label="Topic"
          value={tag}
          onChange={(e) => {
            filter(e.target.value);
            set(0);
          }}
        >
          <option value="">All topics</option>
          {[...new Set(episodes.flatMap((e) => topics(site, e)))]
            .sort()
            .map((t) => (
              <option key={t}>{t}</option>
            ))}
        </select>
      </div>
      <span className="filterCount" aria-live="polite">
        {list.length} {list.length === 1 ? "episode" : "episodes"}
      </span>
      <div className="episodeRows">
        {list.slice(0, end).map((e) => (
          <article key={e.id}>
            <Cover e={e} site={site} />
            {play(e)}
            <a href={path(e)}>
              <small>
                {date(e)} · {Math.ceil(e.duration / 60)} min{" "}
                {e.explicit && site.podcast?.explicit !== false
                  ? "· Explicit"
                  : ""}
              </small>
              <strong>{episodeTitle(site, e)}</strong>
              <Resume episode={e} />
            </a>
            {(() => {
              const v = mediaFor(site, e);
              if (!v) return null;
              return v.external ? (
                <a
                  className="watchTag"
                  href={v.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={"Watch " + e.title + " on Spotify"}
                >
                  <ExternalLink size={16} />
                  <span>Spotify</span>
                </a>
              ) : (
                <a
                  className="watchTag"
                  href={path(e) + (path(e).includes("?") ? "&" : "?") + "watch=1"}
                  aria-label={"Watch " + e.title}
                >
                  <Film size={18} />
                  <span>Watch</span>
                </a>
              );
            })()}
            {favorite(e)}
            <ListenOn site={site} e={e} compact />
            <a aria-label={"Show notes for " + e.title} href={path(e)}>
              <ArrowUpRight />
            </a>
          </article>
        ))}
      </div>
      {!list.length && (
        <p>
          {q || series || tag
            ? "No episodes match these filters."
            : tab === "Favorites"
              ? "Tap a heart to save an episode in this browser."
              : "Episodes you play in this browser will appear here."}
        </p>
      )}
      {end < list.length && (
        <div className="archiveMore">
          <button className="outline" onClick={() => set(end + 8)}>
            More episodes <ChevronDown size={17} />
          </button>
          {list.length - end > 8 && (
            <button className="outline" onClick={() => set(list.length)}>
              Show all ({list.length})
            </button>
          )}
        </div>
      )}
    </div>
  );
}
export function Episode({ site, e, at, watchVideo }) {
  const { play, active, favorite, start, audio } = useContext(Listening);
  const [shared, share] = useState(""),
    [copiedKind, setCopiedKind] = useState(""),
    [search, set] = useState("");
  const copyTimer = useRef(null);
  useEffect(() => () => clearTimeout(copyTimer.current), []);
  const x = extraFor(site, e);
  const video = mediaFor(site, e);
  const archive = site.sections.find(
    (s) => s._type === "episodes" && visible(s),
  );
  const guests = [
    ...site.sections,
    ...(site.pages || []).flatMap((p) => p.sections),
  ]
    .filter((s) => s._type === "directory" && visible(s))
    .flatMap((s) => s.items)
    .filter((g) => g.appearances?.includes(e.id));
  const lines = chapters(x.chapters).filter(Boolean);
  const results = x.transcript
    ?.split("\n")
    .filter((line) => line.toLowerCase().includes(search.toLowerCase()));
  async function copy(stamp) {
    const flash = (msg, kind = "") => {
      share(msg);
      setCopiedKind(kind);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => {
        share("");
        setCopiedKind("");
      }, 2500);
    };
    if (location.protocol === "file:") {
      flash("Open the site to share");
      return;
    }
    const url = new URL(path(e), location.origin);
    if (stamp) {
      const sec = Math.floor(audio.current?.currentTime || 0);
      if (sec > 0) url.searchParams.set("t", sec);
    }
    try {
      await navigator.clipboard.writeText(url.href);
      flash(
        stamp ? "Timestamp copied" : "Link copied",
        stamp ? "time" : "url",
      );
    } catch {
      window.prompt("Copy episode link", url.href);
    }
  }
  return (
    <div
      className="pc-wrap detail episode"
      data-layout={choice(site, "episodePage")}
    >
      <a href={archive ? "/#" + archive._key : "/"}>
        <ArrowLeft />
        {archive ? "All episodes" : "Home"}
      </a>
      <Cover site={site} e={e} showArt />
      <small>
        {date(e)} · {time(e.duration)}{" "}
        {e.explicit && site.podcast?.explicit !== false ? "· Explicit" : ""}
      </small>
      <h1>{episodeTitle(site, e)}</h1>
      <div className="tags">
        {topics(site, e).map((t) => (
          <a
            key={t}
            href={
              "/?topic=" +
              encodeURIComponent(t) +
              (archive ? "#" + archive._key : "#episodes")
            }
          >
            {t}
          </a>
        ))}
      </div>
      <div className="controls epControls">
        {play(e, true, "Play episode")}
        <div className="epActions">
          <ListenOn site={site} e={e} />
          <button className="outline" onClick={() => copy(false)}>
            {copiedKind === "url" ? <Check size={16} /> : <Share2 size={16} />}
            {copiedKind === "url" ? "Copied!" : "Copy link"}
          </button>
          {active === e && (
            <button className="outline" onClick={() => copy(true)}>
              {copiedKind === "time" && <Check size={16} />}
              {copiedKind === "time"
                ? "Timestamp copied!"
                : "Share current time"}
            </button>
          )}
          {favorite(e)}
        </div>
        {shared && <span role="status">{shared}</span>}
      </div>
      {video && (
        <Video key={video.url} item={video} episode auto={watchVideo} />
      )}
      {at != null ? (
        <button className="jump" onClick={() => start(e, at)}>
          Play from {time(at)}
        </button>
      ) : (
        <Resume episode={e} />
      )}
      <div className="showNotes">
        <small className="notesLabel">Show notes</small>
        <p>{e.notes}</p>
        {x.intro && <p>{x.intro}</p>}
      </div>
      {lines.length > 0 && (
        <section>
          <h2>Chapters</h2>
          {lines.map((c) => (
            <button
              className="jump"
              key={c.start}
              onClick={() => start(e, c.start)}
            >
              <Play size={14} />
              {time(c.start)} · {c.title}
            </button>
          ))}
        </section>
      )}
      {guests.map((g) => (
        <section key={g._key}>
          <h2>{g.name}</h2>
          {imageSrc(g.image) && (
            <img className="epArt" src={imageSrc(g.image)} alt={g.name} />
          )}
          <p>{g.body}</p>
          {linkFor(g.url) && (
            <a href={g.url}>
              Guest profile <ArrowUpRight />
            </a>
          )}
        </section>
      ))}
      {x.resources && (
        <section>
          <h2>Sources & links</h2>
          {sources(x.resources).map(
            ({ name, url }, i) =>
              linkFor(url) && (
                <a className="jump" key={i} href={url}>
                  {name}
                  <ArrowUpRight />
                </a>
              ),
          )}
        </section>
      )}
      {x.transcript && (
        <details>
          <summary>Transcript</summary>
          <input
            type="search"
            placeholder="Find in transcript"
            aria-label="Find in transcript"
            value={search}
            onChange={(ev) => set(ev.target.value)}
          />
          <p>{results.join("\n") || "No matching lines."}</p>
        </details>
      )}
      {x.sponsor && (
        <section>
          <small>Episode sponsor</small>
          <h2>{x.sponsor}</h2>
          {linkFor(x.sponsorUrl) && (
            <a href={x.sponsorUrl}>
              Visit sponsor <ArrowUpRight />
            </a>
          )}
        </section>
      )}
      <section>
        <h2>Keep listening</h2>
        {related(site, e).map((other) => (
          <article key={other.id}>
            {play(other)}
            <a href={path(other)}>{episodeTitle(site, other)}</a>
            <ListenOn site={site} e={other} compact />
          </article>
        ))}
      </section>
    </div>
  );
}
