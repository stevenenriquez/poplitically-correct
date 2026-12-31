import React, { useRef, useState } from "react";
import { ArrowUpRight, Headphones, X } from "lucide-react";
import { links, safe, initial } from "../lib/model";
import { episodeTitle, extraFor } from "../lib/library";
import { spotifyId, videoId } from "../lib/catalog";

function destinations(site, e) {
  const video = extraFor(site, e);
  const override = video.hideVideo ? undefined : video.video;
  const spotify = spotifyId(override) || e.spotify?.id;
  const youtube = videoId(override);
  const urls = {
    spotify: spotify && "https://open.spotify.com/episode/" + spotify,
    apple: e.appleId && initial.links.apple + "?i=" + e.appleId,
    heart: e.heartSlug && initial.links.heart + "/episode/" + e.heartSlug + "/",
    youtube: youtube && "https://www.youtube.com/watch?v=" + youtube,
  };
  return Object.entries(urls).flatMap(([key, url]) => {
    const show = safe(site.links?.[key]);
    if (!show) return [];
    const direct =
      url &&
      (key === "youtube" ||
        show.split(/[?#]/)[0].replace(/\/$/, "") === initial.links[key]);
    return [
      {
        key,
        href: direct ? url : show,
        label: direct ? "Episode" : "Show page",
      },
    ];
  });
}

export default function ListenOn({ site, e, compact = false }) {
  const choices = destinations(site, e);
  const dialog = useRef(null);
  const [opened, setOpen] = useState(false);
  if (!choices.length) return null;
  const title = episodeTitle(site, e);
  return (
    <>
      <button
        type="button"
        className={compact ? "listenOn" : "outline listenOn"}
        aria-label={"Listen on a platform · " + title}
        title="Listen on a platform"
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
          dialog.current.showModal();
        }}
      >
        <Headphones size={compact ? 21 : 18} />
        <span>Listen on</span>
      </button>
      <dialog
        className="listenChoices"
        ref={dialog}
        aria-label={"Listen on · " + title}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close();
        }}
      >
        <div>
          <button
            type="button"
            aria-label="Close platform picker"
            onClick={() => dialog.current.close()}
          >
            <X size={19} />
          </button>
          <div className="choiceHeading">Listen on</div>
          <div className="choiceTitle">{title}</div>
          {opened &&
            choices.map(({ key, href, label }) => (
              <a
                key={key}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => dialog.current.close()}
              >
                <i className={"service service-" + key} aria-hidden="true" />
                {links[key]}
                <span>{label}</span>
                <ArrowUpRight size={17} />
              </a>
            ))}
        </div>
      </dialog>
    </>
  );
}
