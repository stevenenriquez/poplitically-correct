import React from "react";
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Heart,
  Volume2,
  VolumeX,
  AudioLines,
  X,
} from "lucide-react";
import { time } from "../lib/library";
import "../styles/deck.css";

const bars = Array.from({ length: 100 }, (_, i) => (
  <i
    key={i}
    style={{
      height:
        10 +
        88 * Math.abs(Math.sin(i * 0.22 + 0.5) * Math.cos(i * 2.4)) ** 0.7 +
        "%",
    }}
  />
));
const stamp = (n) => time(Math.max(0, n)).replace(/^00:/, "");
export default function Deck({
  styleName,
  episode,
  playing,
  toggle,
  elapsed,
  duration,
  seek,
  rate,
  setRate,
  muted,
  mute,
  liked,
  like,
  artwork = "/assets/cover.jpg",
  href,
  close,
  volume,
  setVolume,
  waiting,
  numbers = true,
}) {
  const code = episode.title.match(/^S(\d+)E(\d+):\s*/i);
  const name = episode.title.slice(code?.[0].length || 0);
  const percent = (muted ? 0 : Math.round(volume * 100)) + "%";
  const Toggle = playing ? Pause : Play;
  const Track = href ? "a" : "div";
  const signal = styleName === "signal";
  const vinyl = styleName === "vinyl";
  return (
    <div className={"deck " + styleName} data-playing={playing}>
      <div className="artwork" aria-hidden="true">
        {vinyl && <div className="disc" />}
        <img
          src={artwork}
          alt=""
          onError={(e) => {
            if (e.target.getAttribute("src") !== "/assets/cover.jpg")
              e.target.src = "/assets/cover.jpg";
          }}
        />
      </div>
      <Track className={href ? "track now" : "track"} href={href}>
        <span>
          {signal && <AudioLines size={15} />}
          {numbers && code
            ? "Season " + code[1] + "  ·  Episode " + code[2]
            : "Poplitically Correct"}
        </span>
        <b title={name}>{name}</b>
      </Track>
      <div className="transport">
        <button aria-label="Back 15 seconds" onClick={() => seek(elapsed - 15)}>
          <RotateCcw />
          <span>15</span>
        </button>
        <button
          className="play"
          aria-label={(playing ? "Pause" : "Play") + (href ? " audio" : "")}
          onClick={toggle}
        >
          <Toggle fill="currentColor" />
        </button>
        <button
          aria-label="Forward 30 seconds"
          onClick={() => seek(elapsed + 30)}
        >
          <RotateCw />
          <span>30</span>
        </button>
      </div>
      <div
        className="timeline"
        style={{
          "--amount": (duration ? (100 * elapsed) / duration : 0) + "%",
        }}
      >
        <time>{waiting ? "Loading…" : stamp(elapsed)}</time>
        <div className="rail">
          {signal ? (
            <>
              <div className="wave">{bars}</div>
              <div className="wave played">{bars}</div>
            </>
          ) : (
            <div className="line" />
          )}
          <div className="marker" />
          <input
            type="range"
            aria-label="Seek"
            min="0"
            max={duration}
            value={Math.min(elapsed, duration)}
            aria-valuetext={stamp(elapsed)}
            onChange={(e) => seek(Number(e.target.value))}
          />
        </div>
        <time>{stamp(duration)}</time>
      </div>
      <div className="tools">
        <div className="speedControl">
          <span aria-hidden="true">{rate}×</span>
          <select
            aria-label="Playback speed"
            title="Playback speed"
            value={rate}
            onChange={(e) => setRate(+e.target.value)}
          >
            {[0.75, 1, 1.25, 1.5, 1.75, 2].map((v) => (
              <option key={v} value={v}>
                {v}×
              </option>
            ))}
          </select>
        </div>
        <div className="sound">
          <button aria-label={muted ? "Unmute" : "Mute"} onClick={mute}>
            {muted ? <VolumeX /> : <Volume2 />}
          </button>
          <label className="volumePanel" style={{ "--level": percent }}>
            <span aria-hidden="true" />
            <input
              aria-label="Volume"
              aria-valuetext={percent}
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={muted ? 0 : volume}
              onChange={(e) => setVolume(e.target.valueAsNumber)}
            />
          </label>
        </div>
        {like && (
          <button aria-label="Favorite" aria-pressed={liked} onClick={like}>
            <Heart fill={liked ? "currentColor" : "none"} />
          </button>
        )}
      </div>
      {close && (
        <button
          className="closePlayer"
          aria-label="Close player"
          onClick={close}
        >
          <X size={19} />
        </button>
      )}
    </div>
  );
}
