import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Monitor,
  Smartphone,
  Minimize2,
  Maximize2,
  ChevronUp,
  X,
} from "lucide-react";
import Site from "../site/Site";

const DESKTOP_W = 1280;
const DESKTOP_H = 800;
const PHONE_W = 390;
const PHONE_H = 720;

export default function PreviewPip({
  doc,
  mode,
  setMode,
  phone,
  setPhone,
  watch,
  privacy,
  slug,
  id,
  focusTarget,
}) {
  const winRef = useRef(null);
  const screenRef = useRef(null);
  const scrollRef = useRef(null);
  const barRef = useRef(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const setModeRef = useRef(setMode);
  setModeRef.current = setMode;
  const [box, setBox] = useState({ w: 0, h: 0 });

  const siteEl = useMemo(
    () => (
      <Site
        config={doc}
        watch={watch}
        privacy={privacy}
        slug={slug}
        id={id}
        embedded
      />
    ),
    [doc, watch, privacy, slug, id],
  );

  useEffect(() => {
    if (mode === "closed" || mode === "tucked") return;
    const el = screenRef.current;
    if (!el) return;
    const update = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode, phone]);

  const full = mode === "full";
  const tucked = mode === "tucked";
  const targetW = phone ? PHONE_W : DESKTOP_W;
  const targetH = phone ? PHONE_H : DESKTOP_H;

  const useNativeFull = full && (phone ? box.w <= 430 : box.w >= 860);
  let scale = 1;
  let frameW = box.w || (phone ? 270 : 380);
  let frameH = 0;

  if (!useNativeFull) {
    if (full) {
      const availW = Math.max(0, (box.w || 390) - 24);
      const availH = Math.max(0, (box.h || 700) - 24);
      scale = phone
        ? Math.min(1, availW / PHONE_W)
        : Math.min(availW / DESKTOP_W, availH / DESKTOP_H);
      frameW = Math.round(targetW * scale);
      frameH = phone ? availH : Math.round(targetH * scale);
    } else {
      scale = frameW / targetW;
      frameH = Math.round(targetH * scale);
    }
  }

  useEffect(() => {
    if (mode === "closed" || mode === "tucked" || !focusTarget?.target) return;
    let cancelled = false;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        if (cancelled) return;
        const container = scrollRef.current;
        if (!container) return;
        if (focusTarget.target === "__top__") {
          container.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        const el =
          focusTarget.target === "__footer__"
            ? container.querySelector("footer")
            : container.querySelector("#" + CSS.escape(focusTarget.target));
        if (!el) return;
        const activeScale = useNativeFull ? 1 : scale || 1;
        const elRect = el.getBoundingClientRect();
        const cRect = container.getBoundingClientRect();
        const elTop =
          container.scrollTop + (elRect.top - cRect.top) / activeScale;
        const elBottom = elTop + elRect.height / activeScale;
        const nextTop =
          elTop <= 180 || elBottom <= container.clientHeight
            ? 0
            : Math.max(0, elTop - 14);
        container.scrollTo({
          top: nextTop,
          behavior: "smooth",
        });
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [mode, phone, focusTarget?.target, focusTarget?.seq, useNativeFull, scale]);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar || mode === "closed") return;

    let active = false;
    let moved = false;
    let startedOnButton = false;
    let startY = 0;
    let lastY = 0;
    let startTime = 0;

    const clampDrag = (dy) => {
      const m = modeRef.current;
      if (m === "full") return Math.max(0, Math.min(280, dy));
      if (m === "tucked") return Math.max(-200, Math.min(28, dy));
      return Math.max(-160, Math.min(260, dy));
    };

    const start = (y, target) => {
      active = true;
      moved = false;
      startedOnButton = !!target?.closest?.("button");
      startY = y;
      lastY = y;
      startTime = performance.now();
    };

    const move = (y, ev) => {
      if (!active) return;
      lastY = y;
      const dy = y - startY;
      if (!moved && Math.abs(dy) < 6) return;
      const win = winRef.current;
      if (!moved) {
        moved = true;
        win?.classList.add("isDragging");
      }
      if (ev.cancelable) ev.preventDefault();
      if (win) win.style.transform = `translate3d(0, ${clampDrag(dy)}px, 0)`;
    };

    const end = () => {
      if (!active) return;
      active = false;
      const dy = lastY - startY;
      const dt = Math.max(1, performance.now() - startTime);
      const vy = dy / dt;
      const win = winRef.current;
      if (win) {
        win.classList.remove("isDragging");
        win.style.transform = "";
      }

      if (!moved) {
        if (!startedOnButton && modeRef.current === "tucked")
          setModeRef.current("open");
        return;
      }

      const m = modeRef.current;
      if (m === "full") {
        if (dy > 190 || vy > 1.1) setModeRef.current("tucked");
        else if (dy > 50 || vy > 0.4) setModeRef.current("open");
      } else if (m === "tucked") {
        if (dy < -150 || vy < -1.0) setModeRef.current("full");
        else if (dy < -24 || vy < -0.3) setModeRef.current("open");
      } else {
        if (dy > 44 || vy > 0.4) setModeRef.current("tucked");
        else if (dy < -50 || vy < -0.4) setModeRef.current("full");
      }
    };

    const onTouchStart = (e) => {
      if (e.touches.length !== 1) return;
      start(e.touches[0].clientY, e.target);
    };
    const onTouchMove = (e) => {
      if (!active || e.touches.length !== 1) return;
      move(e.touches[0].clientY, e);
    };
    const onTouchEnd = () => end();

    const onMouseDown = (e) => {
      if (e.button !== 0) return;
      start(e.clientY, e.target);
    };
    const onMouseMove = (e) => {
      if (!active) return;
      move(e.clientY, e);
    };
    const onMouseUp = () => end();

    bar.addEventListener("touchstart", onTouchStart, { passive: true });
    bar.addEventListener("touchmove", onTouchMove, { passive: false });
    bar.addEventListener("touchend", onTouchEnd);
    bar.addEventListener("touchcancel", onTouchEnd);
    bar.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);

    return () => {
      bar.removeEventListener("touchstart", onTouchStart);
      bar.removeEventListener("touchmove", onTouchMove);
      bar.removeEventListener("touchend", onTouchEnd);
      bar.removeEventListener("touchcancel", onTouchEnd);
      bar.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [mode === "closed"]);

  if (mode === "closed") return null;

  return (
    <div
      ref={winRef}
      className={
        "pipWindow" +
        (full ? " isFull" : "") +
        (tucked ? " isTucked" : "") +
        (phone ? " isPhone" : "")
      }
      role="region"
      aria-label={full ? "Full-screen site preview" : "Floating site preview"}
    >
      <div ref={barRef} className="pipBar">
        <span className="pipGrabber" aria-hidden="true" />
        <div className="pipBarRow">
          <div className="pipModes" role="group" aria-label="Preview size">
            <button
              type="button"
              aria-pressed={!phone}
              onClick={() => {
                setPhone(false);
                if (tucked) setMode("open");
              }}
            >
              <Monitor size={13} />
              Desktop
            </button>
            <button
              type="button"
              aria-pressed={phone}
              onClick={() => {
                setPhone(true);
                if (tucked) setMode("open");
              }}
            >
              <Smartphone size={13} />
              Phone
            </button>
          </div>
          <div className="pipActions">
            {tucked ? (
              <button
                type="button"
                aria-label="Show preview"
                title="Show preview"
                onClick={() => setMode("open")}
              >
                <ChevronUp size={17} />
              </button>
            ) : (
              <button
                type="button"
                aria-label={
                  full ? "Shrink to floating preview" : "Expand full screen"
                }
                title={full ? "Shrink to floating preview" : "Full screen"}
                onClick={() => setMode(full ? "open" : "full")}
              >
                {full ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
              </button>
            )}
            <button
              type="button"
              aria-label="Close preview"
              title="Close"
              onClick={() => setMode("closed")}
            >
              <X size={16} />
            </button>
          </div>
        </div>
      </div>
      <div
        ref={screenRef}
        className={
          "pipScreen" + (full ? " isFull" : "") + (tucked ? " isTucked" : "")
        }
        style={!full ? { height: tucked ? 0 : frameH } : undefined}
        aria-hidden={tucked || undefined}
      >
        {!tucked &&
          (useNativeFull ? (
            <div
              ref={scrollRef}
              className="pipNative"
              style={{ maxWidth: phone ? 390 : "100%" }}
            >
              {siteEl}
            </div>
          ) : (
            <div
              className={full ? "pipFullFrame" : undefined}
              style={full ? { width: frameW, height: frameH } : undefined}
            >
              <div
                ref={scrollRef}
                className="pipInner"
                style={{
                  width: targetW,
                  height: full && phone ? Math.round(frameH / scale) : targetH,
                  transform: `scale(${scale})`,
                }}
              >
                {siteEl}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}
