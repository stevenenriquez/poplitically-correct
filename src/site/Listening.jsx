import { choice, designName } from "../lib/variants";
import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
} from "react";
import { Play, Pause, Heart } from "lucide-react";
import Deck from "./Deck";
import { imageSrc, visible } from "../lib/model";
import { extraFor, path, time } from "../lib/library";
const key = "poplitically.listener.v1";
export const Listening = createContext(null);
function AudioDeck({ audio, seek, episode, ...controls }) {
  const [volume, level] = useState(1),
    [muted, mute] = useState(false);
  const [elapsed, show] = useState(0);
  const [duration, setDuration] = useState(episode.duration);
  const [waiting, wait] = useState(true);
  useEffect(() => {
    const a = audio.current;
    function update() {
      show(Math.floor(a.currentTime));
      if (Number.isFinite(a.duration)) setDuration(Math.floor(a.duration));
      wait(a.readyState < 3 && !a.paused && !a.error);
      level(a.volume);
      mute(a.muted || a.volume === 0);
    }
    const events = [
      "timeupdate",
      "volumechange",
      "seeking",
      "seeked",
      "loadedmetadata",
      "playing",
      "waiting",
      "pause",
      "error",
    ];
    events.forEach((name) => a.addEventListener(name, update));
    update();
    return () => events.forEach((name) => a.removeEventListener(name, update));
  }, [audio]);
  return (
    <Deck
      {...controls}
      episode={episode}
      href={path(episode)}
      duration={duration}
      elapsed={elapsed}
      waiting={waiting}
      seek={(n) => {
        const value = Math.max(0, Math.min(duration, n));
        seek(value);
        show(value);
      }}
      muted={muted}
      mute={() => {
        const el = audio.current;
        if (!el.volume) el.volume = 1;
        el.muted = !muted;
      }}
      volume={volume}
      setVolume={(value) => {
        level(value);
        mute(value === 0);
        audio.current.volume = value;
        audio.current.muted = false;
      }}
    />
  );
}
export function useListening(preview, route, site) {
  const options = site.podcast || {};
  const [video, setVideo] = useState(null);
  function watch(key) {
    if (typeof key === "string") {
      remember(true);
      audio.current?.pause();
      current.current = null;
      mark(false);
      set(null);
      fail(false);
    }
    setVideo(key);
  }

  const audio = useRef(),
    current = useRef(),
    pending = useRef(null),
    last = useRef(-1);
  const [library, setLibrary] = useState({}),
    [playing, mark] = useState(false),
    [error, fail] = useState(false),
    [active, set] = useState(null),
    [speed, rate] = useState(1);
  const cache = useRef({});
  const preferences = useRef(options);
  preferences.current = options;
  function restore(event) {
    if (event?.key && event.key !== key) return;
    try {
      cache.current = JSON.parse(localStorage.getItem(key) || "{}") || {};
      setLibrary(cache.current);
    } catch {}
  }
  useEffect(() => {
    if (preview) return;
    restore();
    window.addEventListener("storage", restore);
    const flush = () => remember(true);
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("storage", restore);
    };
  }, []);
  function update(e, patch) {
    const next = {
      ...cache.current,
      [e.id]: { ...cache.current[e.id], ...patch },
    };
    cache.current = next;
    setLibrary(next);
    if (!preview)
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {}
  }
  function remember(force = false) {
    const el = audio.current,
      e = current.current;
    if (!e || !el || pending.current !== null || !el.readyState) return;
    if (preferences.current.resume === false) return;
    const pos = Math.floor(el.currentTime);
    if (!force && Math.abs(last.current - pos) < 5) return;
    last.current = pos;
    update(e, { pos: el.ended ? 0 : pos, recent: Date.now() });
  }
  function seek(at) {
    const el = audio.current;
    if (el.readyState) {
      el.currentTime = Math.min(
        Math.max(at, 0),
        Number.isFinite(el.duration) ? el.duration : at,
      );
      pending.current = null;
    } else pending.current = at;
  }
  function start(e, at) {
    const el = audio.current;
    setVideo(null);
    if (current.current !== e || error) {
      remember(true);
      current.current = e;
      last.current = -1;
      pending.current =
        at ?? (options.resume !== false ? cache.current[e.id]?.pos : 0) ?? 0;
      el.src = e.audio;
      set(e);
      fail(false);
    } else if (at != null) seek(at);
    el.defaultPlaybackRate = speed;
    el.playbackRate = speed;
    el.play().catch((err) => {
      if (err.name !== "AbortError" && current.current === e) fail(true);
    });
  }
  function play(e, wide = false, label) {
    const on = playing && active === e;
    const Icon = on ? Pause : Play;
    const offset = route.id === e.id ? route.at : undefined;
    const playText = label || "Play latest episode";
    return (
      <button
        className={wide ? "pill" : "round"}
        aria-label={
          (wide
            ? on
              ? "Pause episode "
              : playText + " "
            : on
              ? "Pause "
              : "Play ") + e.title
        }
        onClick={() =>
          on
            ? audio.current.pause()
            : start(e, current.current === e ? undefined : offset)
        }
      >
        <Icon fill="currentColor" size={wide ? 17 : 20} />
        {wide && (on ? "Pause episode" : playText)}
      </button>
    );
  }
  function favorite(e) {
    if (options.favorites === false) return null;
    const liked = !!library[e.id]?.liked;
    return (
      <button
        className="heart"
        aria-label={(liked ? "Remove favorite " : "Favorite ") + e.title}
        aria-pressed={liked}
        onClick={() => update(e, { liked: !liked })}
      >
        <Heart size={21} fill={liked ? "currentColor" : "none"} />
      </button>
    );
  }
  const artworkFor = (episode) =>
    imageSrc(extraFor(site, episode).image) ||
    (!extraFor(site, episode).hideVideo &&
    episode.spotify?.video &&
    site.podcast?.detect !== false
      ? imageSrc(episode.spotify.poster)
      : undefined) ||
    imageSrc(
      site.sections.find((s) => s._type === "hero" && visible(s))?.image,
    ) ||
    "/assets/cover.jpg";

  useEffect(() => {
    if (preview || typeof navigator === "undefined" || !("mediaSession" in navigator))
      return;
    const ms = navigator.mediaSession;
    if (!active) {
      ms.metadata = null;
      return;
    }
    const art = artworkFor(active);
    let src = art;
    try {
      src = new URL(art, location.href).href;
    } catch {}
    const type = src.startsWith("data:image/webp") || src.endsWith(".webp")
      ? "image/webp"
      : src.startsWith("data:image/png") || src.endsWith(".png")
        ? "image/png"
        : "image/jpeg";
    try {
      ms.metadata = new MediaMetadata({
        title: active.title,
        artist: "Zach Rosas",
        album: "Poplitically Correct",
        artwork: [{ src, sizes: "512x512", type }],
      });
    } catch {}
    ms.playbackState = playing ? "playing" : "paused";
    const safeHandler = (action, fn) => {
      try {
        ms.setActionHandler(action, fn);
      } catch {}
    };
    safeHandler("play", () => audio.current?.play().catch(() => {}));
    safeHandler("pause", () => audio.current?.pause());
    safeHandler("seekbackward", (d) =>
      seek((audio.current?.currentTime || 0) - (d?.seekOffset || 15)),
    );
    safeHandler("seekforward", (d) =>
      seek((audio.current?.currentTime || 0) + (d?.seekOffset || 30)),
    );
    safeHandler("seekto", (d) => {
      if (typeof d?.seekTime === "number") seek(d.seekTime);
    });
  }, [preview, active, playing, site]);

  function renderDeck(episode, styleName, inline = false) {
    const liked = !!library[episode.id]?.liked;
    return (
      <AudioDeck
        styleName={styleName}
        key={episode.id}
        episode={episode}
        audio={audio}
        seek={active ? seek : (n) => start(episode, n)}
        artwork={artworkFor(episode)}
        numbers={options.numbers !== false}
        playing={playing}
        toggle={() => (playing ? audio.current.pause() : start(episode))}
        rate={speed}
        setRate={(value) => {
          rate(value);
          audio.current.playbackRate = value;
          audio.current.defaultPlaybackRate = value;
        }}
        liked={liked}
        like={
          options.favorites === false
            ? undefined
            : () => update(episode, { liked: !liked })
        }
        close={
          inline
            ? undefined
            : () => {
                remember(true);
                audio.current.pause();
                current.current = null;
                mark(false);
                set(null);
                fail(false);
              }
        }
      />
    );
  }
  const player = (
    <div
      className="player"
      role="region"
      aria-label="Audio player"
      hidden={!active}
    >
      <audio
        preload="none"
        ref={audio}
        onRateChange={(e) => rate(e.currentTarget.playbackRate)}
        onLoadedMetadata={() => {
          if (pending.current !== null) seek(pending.current);
        }}
        onTimeUpdate={() => remember()}
        onPlay={() => mark(true)}
        onPlaying={() => remember(true)}
        onPause={() => {
          mark(false);
          remember(true);
        }}
        onEnded={() => remember(true)}
        onError={() => {
          fail(true);
          mark(false);
        }}
      />

      {error && active && (
        <span role="alert">
          Audio unavailable.{" "}
          <button onClick={() => start(active)}>Retry</button>
        </span>
      )}
      {active &&
        renderDeck(
          active,
          designName("player", choice(site, "player")).toLowerCase(),
        )}
    </div>
  );
  return {
    library,
    playing,
    speed,
    error,
    renderDeck,
    play,
    favorite,
    player,
    start,
    active,
    audio,
    video,
    watch,
    options,
  };
}
export function Resume({ episode }) {
  const { library, active, options } = useContext(Listening);
  if (active === episode || options.resume === false) return null;
  return library[episode.id]?.pos > 0 ? (
    <span className="resume">Resume at {time(library[episode.id].pos)}</span>
  ) : null;
}
