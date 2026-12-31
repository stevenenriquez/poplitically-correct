import { design, styling } from "../lib/design";
import { episodeTitle, extraFor } from "../lib/library";
import { episodeList } from "../lib/feed";
import { Watch, mediaFor } from "./Media";
import { Archive, Episode } from "./Podcast";
import { Listening, useListening } from "./Listening";
import { useRoute, preset, navUrl } from "../lib/navigation";
import { path, time, date } from "../lib/library";
import { catalog } from "../lib/catalog";
import Extras from "./Extras";
import Privacy from "./Privacy";
import React, { useState, useEffect, useRef } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  AudioLines,
  ChevronDown,
  Menu,
  X,
} from "lucide-react";

import { initial, links, visible, safe, imageSrc, storageKey } from "../lib/model";
import "@fontsource-variable/oswald/index.css";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/fraunces/index.css";
import "../styles/site.css";
import "../styles/podcast.css";
import "../styles/variants.css";
import { choice, layoutOf } from "../lib/variants";
import ListenOn from "./ListenOn";

export function surfaceProps(site) {
  const style = design(site);
  return {
    className: "pc " + site.theme,
    style: styling(site),
    "data-shape": style.shape,
    "data-spacing": style.spacing,
    "data-heading": style.heading,
    "data-sticky": site.appearance?.sticky || undefined,
  };
}
function Platforms({ site }) {
  const platforms = Object.entries(links).map(
    ([k, title]) =>
      safe(site.links?.[k]) && (
        <a key={k} href={site.links[k]}>
          {title}
          <ArrowUpRight size={15} />
        </a>
      ),
  );
  return platforms;
}
export function SiteHeader({ site }) {
  const header = useRef(),
    appearance = site.appearance || {},
    episodes = episodeList(site);
  const [menu, open] = useState(false),
    [follow, show] = useState(false);
  useEffect(() => {
    if (!menu && !follow) return;
    if (menu) header.current?.querySelector("nav a")?.focus();
    const close = () => {
      open(false);
      show(false);
    };
    const outside = (e) => {
      if (!header.current?.contains(e.target)) close();
    };
    const escape = (e) => {
      if (e.key === "Escape") {
        header.current?.querySelector('[aria-expanded="true"]')?.focus();
        close();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu, follow]);
  return (
    <header
      ref={header}
      data-layout={choice(site, "header")}
      onClick={(ev) => {
        if (ev.target.closest("a")) {
          open(false);
          show(false);
        }
      }}
    >
      <div className="pc-wrap row">
        <a href="/" aria-label="Poplitically Correct home">
          <img
            className={imageSrc(appearance.logo) ? "customLogo" : undefined}
            src={
              imageSrc(appearance.logo) || "/assets/PC Logo_Horizontal_RGB.png"
            }
            alt="Poplitically Correct"
          />
        </a>
        <nav className={menu ? "expanded" : ""}>
          {(site.menu ?? preset).map((item) => {
            if (
              item.target === "watch" &&
              !episodes.some((e) => mediaFor(site, e))
            )
              return null;
            const href = navUrl(site, item);
            return (
              href && (
                <a key={item._key} href={href}>
                  {item.label}
                </a>
              )
            );
          })}
        </nav>
        <div className="controls">
          <button
            className="pill followBtn"
            aria-expanded={follow}
            onClick={() => {
              open(false);
              show(!follow);
            }}
          >
            {appearance.followLabel?.trim() || "Follow"}{" "}
            <ChevronDown size={16} />
          </button>
          <div
            className="platforms"
            data-open={follow ? "true" : "false"}
            aria-hidden={!follow}
          >
            <Platforms site={site} />
          </div>
          <button
            className="hamb"
            aria-expanded={menu}
            aria-label="Menu"
            onClick={() => {
              show(false);
              open(!menu);
            }}
          >
            {menu ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>
    </header>
  );
}
export function SiteFooter({ site }) {
  const appearance = site.appearance || {};
  return (
    <footer data-layout={choice(site, "footer")}>
      <div className="pc-wrap">
        {choice(site, "footer") === "B" && (
          <a href="/" className="footerLogo">
            <img
              loading="lazy"
              alt="Poplitically Correct home"
              src={
                imageSrc(appearance.logo) ||
                "/assets/PC Logo_Horizontal_RGB.png"
              }
            />
          </a>
        )}
        <strong>
          {appearance.footerText?.trim() || "Poplitically Correct"}
        </strong>
        {appearance.footerLinks !== false && <Platforms site={site} />}
        {choice(site, "footer") === "C" && (
          <div className="footerNav">
            {(site.menu ?? preset).map((item) => {
              const href = navUrl(site, item);
              if (
                item.target === "watch" &&
                !episodeList(site).some((e) => mediaFor(site, e))
              )
                return null;
              return (
                href && (
                  <a key={item._key} href={href}>
                    {item.label}
                  </a>
                )
              );
            })}
          </div>
        )}
        <a href="/privacy/">Privacy</a>
      </div>
    </footer>
  );
}
export function SiteSection({ s, play, preview, site }) {
  const variant = layoutOf(site, s);
  return (
    <section
      id={s._key}
      data-layout={variant}
      className={s._type + (s.flipped ? " flipped" : "")}
    >
      <Section
        site={site}
        s={s}
        play={play}
        preview={preview}
        variant={variant}
      />
    </section>
  );
}
function Section({ s, play, preview, site, variant }) {
  if (catalog[s._type])
    return <Extras site={site} s={s} play={play} preview={preview} />;
  const episodes = episodeList(site);
  const e = episodes.find((e) => e.id === s.episode) || episodes[0];
  const link = safe(s.url) && (
    <a className="pill" href={s.url}>
      {s.button || "Learn more"} <ArrowUpRight size={18} />
    </a>
  );
  switch (s._type) {
    case "hero":
      return (
        <div className="pc-wrap splash">
          <div>
            <small>
              <AudioLines size={22} />
              {s.label}
            </small>
            <h1>
              {s.title?.split("\n").map((line, i) => (
                <span key={i}>{line}</span>
              ))}
            </h1>
            <p>{s.body}</p>
            <div className="heroActions">
              {play(episodes[0], true)}
              {variant === "C" && <ListenOn site={site} e={episodes[0]} />}
            </div>
          </div>
          <div className="art">
            {variant === "C" && <div className="record" aria-hidden />}
            <img
              fetchPriority="high"
              alt="Podcast cover"
              src={imageSrc(s.image) || "/assets/cover.jpg"}
            />
            <div className="seal">
              <AudioLines size="42%" />
              ON AIR
            </div>
          </div>
        </div>
      );
    case "feature":
      return (
        <div className="pc-wrap spotlight">
          {variant === "B" && (
            <img
              className="featureArt"
              alt=""
              loading="lazy"
              src={
                imageSrc(extraFor(site, e).image) ||
                e.spotify?.poster ||
                "/assets/cover.jpg"
              }
              onError={(ev) => {
                if (ev.currentTarget.getAttribute("src") !== "/assets/cover.jpg")
                  ev.currentTarget.src = "/assets/cover.jpg";
              }}
            />
          )}
          <div>
            <small>
              {s.episode && s.label === "Latest episode"
                ? "Featured episode"
                : s.label}{" "}
              <i /> {date(e)}
            </small>
            <h2>
              <a href={path(e)}>{episodeTitle(site, e)}</a>
            </h2>
            {variant === "B" && <p>{extraFor(site, e).intro || e.notes}</p>}
          </div>
          {variant === "A" && (
            <div className="wave" aria-hidden>
              {Array.from({ length: 62 }, (_, i) => (
                <b
                  key={i}
                  style={{
                    height:
                      12 +
                      Math.abs(Math.cos(i * 0.54) * Math.sin(i * 8)) * 86 +
                      "%",
                  }}
                />
              ))}
            </div>
          )}
          <small>{time(e.duration)}</small>
          {play(e)}
        </div>
      );
    case "episodes":
      return <Archive s={s} site={site} />;
    case "announcement":
      return (
        <div className="pc-wrap notice">
          {variant === "B" && <AudioLines aria-hidden />}
          <span>{s.title}</span>
          {link}
        </div>
      );
    default:
      return (
        <div className="pc-wrap copy">
          {imageSrc(s.image) && (
            <img loading="lazy" src={imageSrc(s.image)} alt={s.title} />
          )}
          <div>
            {variant === "B" && s._type === "about" && (
              <span className="bigQuote" aria-hidden>
                “
              </span>
            )}
            <small>{s.label}</small>
            <h2>{s.title}</h2>
            {s.when && <strong>{s.when}</strong>}
            <p>{s.body}</p>
            {s._type === "guest" ? (
              <a className="pill" href={path(e)}>
                Hear the conversation <ArrowRight size={18} />
              </a>
            ) : (
              link
            )}
          </div>
        </div>
      );
  }
}
export default function Site(props) {
  const { config, project, dataset } = props;

  const [failed, fail] = useState(false),
    [attempt, retry] = useState(0);
  const [saved, update] = useState(props.snapshot || initial);
  useEffect(() => {
    if (config) return;
    if (project) {
      const abort = new AbortController();
      fail(false);
      fetch(
        "https://" +
          project +
          ".api.sanity.io/v2025-02-19/data/doc/" +
          dataset +
          "/website",
        { signal: AbortSignal.any([abort.signal, AbortSignal.timeout(12000)]) },
      )
        .then((r) => {
          if (!r.ok) throw Error();
          return r.json();
        })
        .then((data) => {
          const doc = data.documents?.[0];
          if (doc?.sections) update(doc);
        })
        .catch(() => {
          if (!abort.signal.aborted) fail(true);
        });
      return () => abort.abort();
    } else {
      const restore = (event) => {
        if (event?.key && event.key !== storageKey) return;
        try {
          update(
            JSON.parse(localStorage.getItem(storageKey) || "null") || initial,
          );
        } catch {
          update(initial);
        }
      };
      restore();
      window.addEventListener("storage", restore);
      return () => window.removeEventListener("storage", restore);
    }
  }, [project, dataset, attempt]);
  const site = config || saved;
  const appearance = site.appearance || {};
  const paperColor = design(site).paper;
  useEffect(() => {
    if (config) return;
    document.documentElement.style.backgroundColor = paperColor;
    document.body.style.backgroundColor = paperColor;
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = paperColor;
  }, [config, paperColor]);
  useEffect(() => {
    if (config) return;
    const icon = document.querySelector('link[rel="icon"]');
    if (icon)
      icon.href =
        imageSrc(appearance.favicon) || "/assets/PC Logo_Icon_RGB.png";
  }, [config, appearance.favicon]);
  const episodes = episodeList(site);
  const { route, navigate } = useRoute(props, site);
  const { id, privacy, slug, at } = route;
  const custom = site.pages?.find((p) => p.slug === slug);
  const sections = (custom?.sections || site.sections).filter(
    (s) => visible(s) || (!!config && s._type === "newsletter" && !s.hidden),
  );
  const listener = useListening(!!config, route, site);
  const { play, player } = listener;
  return (
    <Listening.Provider value={listener}>
      <div {...surfaceProps(site)} onClick={navigate}>
        <div className="paper">
          {!config && (
            <a
              className="skipContent"
              href="#main"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById("main")?.focus();
              }}
            >
              Skip to content
            </a>
          )}
          {failed && (
            <div className="notice pc-wrap" role="alert">
              Showing the last built edition.{" "}
              <button className="outline" onClick={() => retry(attempt + 1)}>
                Retry updates
              </button>
            </div>
          )}
          <SiteHeader site={site} />
          <main
            role={props.embedded ? "presentation" : undefined}
            tabIndex={-1}
            id="main"
            key={
              id ||
              slug ||
              (route.watch ? "watch" : privacy ? "privacy" : "home")
            }
          >
            {custom && (
              <div className="pc-wrap pageTitle">
                <h1>{custom.title}</h1>
              </div>
            )}
            {route.missing ? (
              <div className="pc-wrap detail">
                <small>404</small>
                <h1>Page not found</h1>
                <p>
                  That link may have moved. Find the latest episodes on the
                  homepage.
                </p>
                <a className="pill" href="/">
                  Back to the show <ArrowRight />
                </a>
              </div>
            ) : route.watch ? (
              <Watch site={site} />
            ) : privacy ? (
              <Privacy site={site} />
            ) : id && !episodes.some((e) => e.id === id) ? (
              <div className="pc-wrap detail">
                Episode unavailable. <a href="/">Back to the show</a>
              </div>
            ) : id ? (
              <Episode
                site={site}
                e={episodes.find((e) => e.id === id)}
                at={at}
                watchVideo={route.watchVideo}
              />
            ) : slug && !custom ? (
              <div className="pc-wrap detail">
                <h1>Page unavailable</h1>
                <a href="/">Back to the show</a>
              </div>
            ) : (
              sections.map((s) => (
                <SiteSection
                  key={s._key}
                  site={site}
                  s={s}
                  play={play}
                  preview={!!config}
                />
              ))
            )}
          </main>
          <SiteFooter site={site} />
          {player}
        </div>
      </div>
    </Listening.Provider>
  );
}
