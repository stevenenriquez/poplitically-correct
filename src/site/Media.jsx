import { choice } from "../lib/variants";
import { episodeTitle } from "../lib/library";
import { episodeList } from "../lib/feed";
import React, { useContext, useState, useEffect, useId } from "react";
import {
  ArrowUpRight,
  Play,
  Film,
  Headphones,
  ExternalLink,
} from "lucide-react";
import { videoId, spotifyId } from "../lib/catalog";
import { imageSrc } from "../lib/model";
import { extraFor, path, date } from "../lib/library";
import { Listening } from "./Listening";

import "../styles/media.css";

function fallbackArt(event) {
  const img = event.currentTarget;
  if (img.getAttribute("src") !== "/assets/cover.jpg")
    img.src = "/assets/cover.jpg";
}
export function mediaFor(site, e) {
  const x = extraFor(site, e);
  if (x.hideVideo) return null;
  if (x.video && (videoId(x.video) || spotifyId(x.video)))
    return { url: x.video, image: x.image, name: e.title };
  if (!e.spotify?.video || site.podcast?.detect === false) return null;
  return {
    name: e.title,
    url: "https://open.spotify.com/episode/" + e.spotify.id,
    image: x.image || e.spotify.poster,
    external: !e.spotify.playable,
  };
}
export function Video({ item, episode = false, auto = false }) {
  const { video, watch } = useContext(Listening);
  const [loaded, ready] = useState(false);
  const key = useId();
  const spotify = spotifyId(item.url),
    yt = videoId(item.url);
  const open = video === key;
  const provider = spotify ? "Spotify" : "YouTube";
  const href = spotify
    ? "https://open.spotify.com/episode/" + spotify
    : "https://www.youtube.com/watch?v=" + yt;
  const src = spotify
    ? "https://open.spotify.com/embed/episode/" + spotify + "/video"
    : "https://www.youtube-nocookie.com/embed/" + yt + "?autoplay=1";
  useEffect(() => {
    if (auto && !item.external) watch(key);
    return () => watch((prev) => (prev === key ? null : prev));
  }, [key, auto, item.external]);
  const launch = () => {
    ready(false);
    watch(key);
  };
  const closeVideo = () => {
    watch(null);
    if (episode && typeof window !== "undefined") {
      const u = new URL(window.location.href);
      if (u.searchParams.has("watch")) {
        u.searchParams.delete("watch");
        history.replaceState(history.state, "", u);
      }
    }
  };
  return (
    <>
      {open ? (
        <div className="screen">
          {!loaded && <span role="status">Loading {provider}…</span>}
          <iframe
            title={item.name}
            src={src}
            onLoad={() => ready(true)}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : episode && item.external && auto ? (
        <div className="externalVideoCard">
          <div>
            <strong>Watch this episode on {provider}</strong>
            <p>This video episode plays directly on {provider}.</p>
          </div>
          <a className="pill" href={href} target="_blank" rel="noreferrer">
            Open on {provider} <ExternalLink size={16} />
          </a>
        </div>
      ) : !episode && !item.external ? (
        <button
          className="clip"
          aria-label={"Watch " + item.name}
          onClick={launch}
        >
          <img
            onError={fallbackArt}
            alt=""
            loading="lazy"
            src={imageSrc(item.image) || "/assets/cover.jpg"}
          />
          <span>
            <Play fill="currentColor" />
          </span>
        </button>
      ) : null}
      {!episode && (
        <>
          <h3>{item.name}</h3>
          <p>{item.body}</p>
        </>
      )}
      <div className="movieLinks">
        {episode && !open && !item.external && (
          <button className="outline" onClick={launch}>
            <Film size={18} /> Watch video
          </button>
        )}
        {open && (
          <button className="outline" onClick={closeVideo}>
            {episode ? "Back to audio" : "Close video"}
          </button>
        )}
        {(open || !episode || item.external) && (
          <a className="extraLink" href={href} target="_blank" rel="noreferrer">
            Open on {provider} <ArrowUpRight size={17} />
          </a>
        )}
      </div>
    </>
  );
}

export function Cover({ site, e, showArt = false }) {
  const number =
    site.podcast?.numbers !== false && e.title.match(/^S\d+E\d+/i)?.[0];
  const heroArt =
    imageSrc(site.sections?.find((s) => s._type === "hero")?.image) ||
    "/assets/cover.jpg";
  const episodeArt =
    imageSrc(extraFor(site, e).image) || mediaFor(site, e)?.image;
  const image = episodeArt || (showArt || !number ? heroArt : null);
  const [broken, fail] = useState(false);
  useEffect(() => {
    fail(false);
  }, [image]);
  return (
    <span className="episodeCover" aria-hidden>
      {image && !broken ? (
        <>
          <img src={image} loading="lazy" alt="" onError={() => fail(true)} />
          {showArt && !episodeArt && number && (
            <em className="coverBadge">{number}</em>
          )}
        </>
      ) : (
        <>
          <b>{number || "PC"}</b>
          <span>POPLITICALLY</span>
        </>
      )}
    </span>
  );
}

export function Watch({ site }) {
  const videos = episodeList(site).filter((e) => mediaFor(site, e));
  return (
    <div className="pc-wrap watchPage" data-layout={choice(site, "watchPage")}>
      <small>
        <Film /> Poplitically Correct
      </small>
      <h1>Watch the show</h1>
      <div className="movies">
        {videos.map((e) => {
          const v = mediaFor(site, e);
          return (
            <div key={e.id}>
              <a
                className="movieCard"
                href={
                  v.external
                    ? v.url
                    : path(e) + (path(e).includes("?") ? "&" : "?") + "watch=1"
                }
                target={v.external ? "_blank" : undefined}
                rel="noreferrer"
              >
                <span className="poster">
                  <img
                    onError={fallbackArt}
                    alt=""
                    loading="lazy"
                    src={imageSrc(v.image) || "/assets/cover.jpg"}
                  />
                  <span>
                    {v.external ? (
                      <ExternalLink />
                    ) : (
                      <Play fill="currentColor" />
                    )}
                  </span>
                </span>
                <small>
                  {date(e)} · {v.external ? "Open on Spotify" : "Watch episode"}
                </small>
                <h2>{episodeTitle(site, e)}</h2>
              </a>
              <a href={path(e)}>
                <Headphones size={16} /> Audio & show notes
              </a>
            </div>
          );
        })}
      </div>
      {!videos.length && <p>There are no videos available yet.</p>}
    </div>
  );
}
