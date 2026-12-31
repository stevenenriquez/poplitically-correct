import React, { useState, useEffect } from "react";
import { Check, Plus, Eye } from "lucide-react";
import { themes } from "../lib/model";
import {
  parts,
  partTitle,
  letters,
  designName,
  choice,
  designKey,
  readPicks,
  decodePicks,
  designPatch,
  encodePicks,
  picksFor,
} from "../lib/variants";

const SITE_PARTS = [
  ["player", "Appears when playing"],
  ["episodePage", "Episode detail page"],
  ["watchPage", "Watch page"],
];
const SITE_PART_KEYS = new Set(["header", "footer", ...SITE_PARTS.map(([k]) => k)]);

export function incomingCode() {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("designs") || "";
}
export function SectionLayout({ doc, item, set }) {
  const type = item._type;
  const active = item.variant || choice(doc, type);
  return (
    <div className="chipField">
      <div className="chipLabelRow">
        <span className="chipLabel">Layout style</span>
        {item.variant && (
          <button
            type="button"
            className="miniReset"
            onClick={() => set(undefined)}
          >
            Use default
          </button>
        )}
      </div>
      <div className="chipRow" role="group" aria-label="Layout style">
        {letters.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={active === v}
            onClick={() => set(v)}
          >
            {designName(type, v)}
          </button>
        ))}
      </div>
    </div>
  );
}
export default function DesignEditor({
  doc,
  edit,
  done,
  blocked = false,
  onFocusType,
  onEnableSection,
  tabBar,
}) {
  const [code, enter] = useState(incomingCode);
  const [local, refresh] = useState(readPicks);
  const [copiedCode, setCopiedCode] = useState(false);
  useEffect(() => {
    const update = (e) => {
      if (e.key === designKey || !e.key) refresh(readPicks());
    };
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, []);
  const incoming = code ? decodePicks(code) : local;
  const changes = incoming
    ? parts.filter((k) => choice(doc, k) !== incoming.variants[k])
    : [];
  const themeChanged = incoming && doc.theme !== incoming.theme;
  function clearOverrides(types) {
    const set = new Set(types);
    const clean = (list) =>
      list.map((s) => {
        if (!set.has(s._type) || !s.variant) return s;
        const { variant: _, ...rest } = s;
        return rest;
      });
    return {
      sections: clean(doc.sections),
      ...(doc.pages
        ? {
            pages: doc.pages.map((p) => ({
              ...p,
              sections: clean(p.sections),
            })),
          }
        : {}),
    };
  }
  function change(type, v) {
    const picks = picksFor(doc);
    picks.variants[type] = v;
    edit({ ...designPatch(doc, picks), ...clearOverrides([type]) });
    onFocusType?.(type);
  }
  function apply() {
    edit({ ...designPatch(doc, incoming), ...clearOverrides(parts) });
    const url = new URL(location.href);
    if (url.searchParams.has("designs")) {
      url.searchParams.delete("designs");
      history.replaceState(history.state, "", url);
    }
    done();
  }
  const hasIncoming = !!code || changes.length > 0 || themeChanged;
  const visibleTypes = [];
  for (const s of doc.sections) {
    if (!s.hidden && !visibleTypes.includes(s._type))
      visibleTypes.push(s._type);
  }
  const activeSet = new Set(["header", "footer", ...visibleTypes]);
  const hiddenSet = new Set(
    doc.sections
      .filter((s) => s.hidden && !activeSet.has(s._type))
      .map((s) => s._type),
  );
  const activeList = ["header", ...visibleTypes, "footer"];
  const inactiveList = [
    ...[...hiddenSet],
    ...parts.filter(
      (k) => !SITE_PART_KEYS.has(k) && !activeSet.has(k) && !hiddenSet.has(k),
    ),
  ];

  const renderRow = (k, { unused = false, hidden = false, badge = "" } = {}) => (
    <div
      className={"chipField compact" + (unused ? " isUnused" : "")}
      key={k}
    >
      <div className="chipLabelRow">
        <span className="chipLabel">{partTitle(k)}</span>
        {badge && <span className="sectionMetaTag">{badge}</span>}
        {unused && onEnableSection && (
          <button
            type="button"
            className="sectionEnableBtn"
            onClick={() => onEnableSection(k)}
          >
            {hidden ? (
              <>
                <Eye size={13} /> Show
              </>
            ) : (
              <>
                <Plus size={13} /> Add
              </>
            )}
          </button>
        )}
      </div>
      <div className="chipRow" role="group" aria-label={partTitle(k)}>
        {letters.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={choice(doc, k) === v}
            onClick={() => change(k, v)}
          >
            {designName(k, v)}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="stylePicker">
      {tabBar}
      <h2>Section styles</h2>
      <p className="quietHint">
        Tap a layout below to preview it live on your site.
      </p>
      <h3>On your homepage</h3>
      {activeList.map((k) => renderRow(k))}

      <details>
        <summary>Site pages &amp; player</summary>
        {SITE_PARTS.map(([k, note]) => renderRow(k, { badge: note }))}
      </details>

      {inactiveList.length > 0 && (
        <details>
          <summary>Not on homepage ({inactiveList.length})</summary>
          {inactiveList.map((k) =>
            renderRow(k, { unused: true, hidden: hiddenSet.has(k) }),
          )}
        </details>
      )}

      <details className="importDetails" open={hasIncoming || blocked}>
        <summary>Import or copy style code</summary>
        <div className="importStyles">
          <label>
            Style code
            <input
              value={code}
              placeholder={
                local
                  ? "Using picks from this browser"
                  : "Paste a code from the Design Library"
              }
              onChange={(e) => enter(e.target.value.trim())}
            />
          </label>
          {code && !incoming && (
            <p role="alert">Check the code copied from the Design Library.</p>
          )}
          {incoming && (
            <>
              <p>
                {code ? "From style code" : "From this browser"} ·{" "}
                {themes[incoming.theme][0]}
              </p>
              {changes.length > 0 || themeChanged ? (
                <>
                  <ul>
                    {themeChanged && (
                      <li>Theme · {themes[incoming.theme][0]}</li>
                    )}
                    {changes.map((k) => (
                      <li key={k}>
                        {partTitle(k)} ·{" "}
                        <b>{designName(k, incoming.variants[k])}</b>
                      </li>
                    ))}
                  </ul>
                  {blocked && (
                    <p role="alert">
                      Recover or discard your unpublished draft in the banner
                      above before applying these choices.
                    </p>
                  )}
                  <button className="add" onClick={apply}>
                    <Check /> Apply choices to draft
                  </button>
                </>
              ) : (
                <p>Matches your current draft.</p>
              )}
            </>
          )}
          <button
            className="full"
            onClick={async () => {
              const text = encodePicks(picksFor(doc));
              try {
                await navigator.clipboard.writeText(text);
                setCopiedCode(true);
                setTimeout(() => setCopiedCode(false), 2500);
              } catch {
                window.prompt("Copy style code", text);
              }
            }}
          >
            {copiedCode ? (
              <>
                <Check size={16} /> Style code copied
              </>
            ) : (
              "Copy current style code"
            )}
          </button>
        </div>
      </details>
    </div>
  );
}
