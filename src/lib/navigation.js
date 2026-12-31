import { metadata } from "./metadata";
import { visible } from "./model";
import { linkFor } from "./catalog";
import { useEffect, useState } from "react";
import { find } from "./library";
export const pageUrl = (p) => "/?page=" + encodeURIComponent(p.slug);
export const preset = Object.entries({
  episodes: "Episodes",
  watch: "Watch",
  about: "About",
  host: "Host",
  newsletter: "Newsletter",
}).map(([target, label]) => ({
  _key: target,
  _type: "menuLink",
  target,
  label,
}));
export function navUrl(doc, item) {
  const { target, url } = item;
  if (target === "external") return linkFor(url);
  if (target === "watch") return "/watch/";
  if (target === "privacy") return "/privacy/";
  if (target === "home") return "/";
  const p = doc.pages?.find((p) => p._key === target);
  if (p) return pageUrl(p);
  const section = doc.sections.find((s) => s._key === target && visible(s));
  if (section) return "/#" + target;
}
export function readRoute(url) {
  if (url.origin !== location.origin) return;
  if (url.pathname === "/watch/") return { watch: true };
  if (url.pathname === "/privacy/") return { privacy: true };
  if (url.pathname === "/" && url.searchParams.has("listen")) {
    const at = Number(url.searchParams.get("t"));
    return {
      id: url.searchParams.get("listen"),
      at: at > 0 && Number.isFinite(at) ? at : undefined,
      watchVideo: url.searchParams.has("watch"),
    };
  }
  if (url.pathname === "/")
    return { slug: url.searchParams.get("page") || "", hash: url.hash };
  const e = find(url.pathname.match(/^\/episodes\/([^/]+)\/?$/)?.[1]);
  if (e) {
    const at = Number(url.searchParams.get("t"));
    return {
      id: e.id,
      watchVideo: url.searchParams.get("watch") === "1",
      at:
        url.searchParams.has("t") &&
        Number.isFinite(at) &&
        at >= 0 &&
        at < e.duration
          ? at
          : undefined,
    };
  }
}
export function useRoute(props, site) {
  const [route, set] = useState({
    missing: props.missing,
    id: props.id,
    privacy: props.privacy,
    watch: props.watch,
  });
  useEffect(() => {
    if (props.config) return;
    const sync = () =>
      set(readRoute(new URL(location.href)) || { missing: true });
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  const page = site.pages?.find((p) => p.slug === route.slug);
  useEffect(() => {
    if (props.config) return;
    const base =
      document.querySelector('meta[property="og:url"]')?.content ||
      location.origin;
    const info = metadata({
      ...route,
      base,
      site,
      episode: find(route.id, site),
      page,
    });
    document.title = info.title;
    const setMeta = (name, content) => {
      const el = document.querySelector(
        'meta[property="' + name + '"],meta[name="' + name + '"]',
      );
      if (el) el.content = content;
    };
    setMeta("description", info.description);
    setMeta("og:title", info.title);
    setMeta("og:image:alt", info.title);
    setMeta("og:description", info.description);
    setMeta("og:url", info.canonical);
    setMeta("og:image", info.image);
    setMeta("twitter:card", info.card);
    let canonical = document.querySelector('link[rel="canonical"]');
    let robots = document.querySelector('meta[name="robots"]');
    if (route.missing) {
      canonical?.remove();
      if (!robots) {
        robots = document.head.appendChild(document.createElement("meta"));
        robots.name = "robots";
        robots.content = "noindex";
        robots.dataset.missing = "true";
      }
    } else {
      if (robots?.dataset.missing) robots.remove();
      if (!canonical) {
        canonical = document.head.appendChild(document.createElement("link"));
        canonical.rel = "canonical";
      }
      canonical.href = info.canonical;
    }
    let script = document.querySelector('script[type="application/ld+json"]');
    if (info.schema) {
      if (!script) {
        script = document.createElement("script");
        script.type = "application/ld+json";
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(info.schema).replace(/</g, "\\u003c");
    } else script?.remove();
    if (route.hash)
      document.getElementById(route.hash.slice(1))?.scrollIntoView();
  }, [route, page?.title, site]);
  function navigate(ev) {
    if (
      props.config ||
      ev.defaultPrevented ||
      ev.ctrlKey ||
      ev.metaKey ||
      ev.shiftKey ||
      ev.altKey ||
      ev.button !== 0
    )
      return;
    const a = ev.target.closest("a");
    if (!a || a.target || a.hasAttribute("download")) return;
    const next = readRoute(new URL(a.href));
    if (!next) return;
    ev.preventDefault();
    history.pushState(null, "", a.href);
    set(next);
    requestAnimationFrame(() => {
      const target = document.getElementById(next.hash?.slice(1) || "main");
      if (target) {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
    });
    if (!next.hash) window.scrollTo({ top: 0, behavior: "instant" });
  }
  return { route: props.config ? props : route, navigate };
}
