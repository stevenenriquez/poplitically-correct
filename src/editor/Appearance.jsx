import React, { useState } from "react";
import { Plus, X } from "lucide-react";
import { design, fonts, contrast } from "../lib/design";
import { themes, imageSrc, uid } from "../lib/model";
import { picksFor } from "../lib/variants";

const fontFamily = {
  oswald: '"Oswald Variable", sans-serif',
  sans: '"DM Sans Variable", sans-serif',
  serif: '"Fraunces Variable", serif',
};

export default function Appearance({ doc, edit, upload, tabBar }) {
  const [naming, setNaming] = useState(false);
  const [lookName, setLookName] = useState("");
  const a = doc.appearance || {},
    d = design(doc);
  const presets = a.presets || [];
  const current = a.styles?.find((s) => s._key === doc.theme);
  const update = (patch) =>
    edit({ appearance: { ...a, _type: "appearanceOptions", ...patch } });
  const rest = (a.styles || []).filter((s) => s._key !== doc.theme);
  const change = (key, value) =>
    update({
      styles: [
        ...rest,
        { _key: doc.theme, _type: "themeStyle", ...current, [key]: value },
      ],
    });

  function saveCurrentLook(e) {
    e.preventDefault();
    const trimmed = lookName.trim();
    if (!trimmed) return;
    const picks = picksFor(doc);
    const snapshot = {
      _key: uid("look"),
      _type: "savedLook",
      name: trimmed,
      theme: doc.theme,
      style: {
        _type: "themeStyle",
        paper: d.paper,
        ink: d.ink,
        primary: d.primary,
        accent: d.accent,
        heading: d.heading,
        body: d.body,
        shape: d.shape,
        spacing: d.spacing,
      },
      variants: { _type: "moduleStyles", ...picks.variants },
    };
    update({ presets: [...presets, snapshot] });
    setLookName("");
    setNaming(false);
  }

  function applyLook(look) {
    const cleanSections = (list) =>
      list.map((s) => {
        if (!s.variant) return s;
        const { variant: _, ...withoutVariant } = s;
        return withoutVariant;
      });
    const otherStyles = (a.styles || []).filter((s) => s._key !== look.theme);
    const nextStyle = {
      ...look.style,
      _key: look.theme,
      _type: "themeStyle",
    };
    edit({
      theme: look.theme,
      appearance: {
        ...a,
        _type: "appearanceOptions",
        styles: [...otherStyles, nextStyle],
        ...(look.variants
          ? { variants: { _type: "moduleStyles", ...look.variants } }
          : {}),
      },
      sections: cleanSections(doc.sections),
      ...(doc.pages
        ? {
            pages: doc.pages.map((p) => ({
              ...p,
              sections: cleanSections(p.sections),
            })),
          }
        : {}),
    });
  }

  function isLookActive(look) {
    if (doc.theme !== look.theme || !look.style) return false;
    return (
      d.paper === look.style.paper &&
      d.ink === look.style.ink &&
      d.primary === look.style.primary &&
      d.accent === look.style.accent &&
      d.heading === look.style.heading &&
      d.body === look.style.body &&
      d.shape === look.style.shape &&
      d.spacing === look.style.spacing
    );
  }

  return (
    <>
      {tabBar}
      <h2>Style &amp; Colors</h2>
      <div className="swatches" role="group" aria-label="Theme">
        {Object.entries(themes).map(([k, [title, bg, ink, accent]]) => (
          <button
            key={k}
            type="button"
            aria-pressed={doc.theme === k}
            onClick={() => edit({ theme: k })}
          >
            <span
              style={{
                background: bg,
                color: ink,
                borderBottom: "4px solid " + accent,
              }}
            >
              Aa
            </span>
            {title}
          </button>
        ))}
      </div>
      <div className="savedLooks">
        <div className="savedLooksHead">
          <span>
            Saved looks{presets.length ? ` (${presets.length})` : ""}
          </span>
          {!naming && (
            <button
              type="button"
              className="saveLookTrigger"
              onClick={() => setNaming(true)}
            >
              <Plus size={13} /> Save current
            </button>
          )}
        </div>
        {naming && (
          <form className="saveLookForm" onSubmit={saveCurrentLook}>
            <input
              type="text"
              maxLength={28}
              placeholder="Name this look (e.g. Election Night)"
              value={lookName}
              autoFocus
              onChange={(e) => setLookName(e.target.value)}
            />
            <button
              type="submit"
              className="saveLookSubmit"
              disabled={!lookName.trim()}
            >
              Save
            </button>
            <button
              type="button"
              className="saveLookCancel"
              aria-label="Cancel"
              onClick={() => {
                setNaming(false);
                setLookName("");
              }}
            >
              <X size={15} />
            </button>
          </form>
        )}
        {presets.length > 0 && (
          <div className="swatches savedLooksGrid" role="group" aria-label="Saved looks">
            {presets.map((look) => {
              const s = look.style || {};
              const active = isLookActive(look);
              return (
                <div className="savedLookCard" key={look._key}>
                  <button
                    type="button"
                    className="savedLookBtn"
                    aria-pressed={active}
                    onClick={() => applyLook(look)}
                  >
                    <span
                      style={{
                        background: s.paper || "#faf7ef",
                        color: s.ink || "#131420",
                        borderBottom: "4px solid " + (s.primary || "#225fff"),
                        fontFamily: fontFamily[s.heading] || undefined,
                      }}
                    >
                      Aa
                    </span>
                    {look.name}
                  </button>
                  <button
                    type="button"
                    className="savedLookDel"
                    aria-label={"Delete " + look.name}
                    title="Delete saved look"
                    onClick={() =>
                      update({
                        presets: presets.filter((p) => p._key !== look._key),
                      })
                    }
                  >
                    <X size={12} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <p className="quietHint">Colors, fonts, and spacing save per theme.</p>
      <div className="colorCard">
        {Object.entries({
          paper: "Background",
          ink: "Text",
          primary: "Buttons & links",
          accent: "Highlights",
        }).map(([k, label]) => (
          <label className="colorRow" key={k}>
            <span>{label}</span>
            <input
              type="color"
              aria-label={label}
              value={d[k]}
              onChange={(e) => change(k, e.target.value)}
            />
          </label>
        ))}
      </div>
      {current &&
        (contrast(d.paper, d.ink) < 4.5 ||
          contrast(d.primary, d.paper) < 3) && (
          <p role="alert">
            Some text may be hard to read. Increase contrast between background,
            text, and button colors.
          </p>
        )}
      {[
        ["heading", "Heading font", fonts, "font"],
        ["body", "Body font", fonts, "font"],
        [
          "shape",
          "Button shape",
          { pill: "Pill", soft: "Rounded", square: "Square" },
          "shape",
        ],
        [
          "spacing",
          "Section spacing",
          { compact: "Compact", standard: "Standard", airy: "Spacious" },
          "spacing",
        ],
      ].map(([k, label, options, kind]) => (
        <div className="chipField" key={k}>
          <span className="chipLabel">{label}</span>
          <div className="chipRow" role="group" aria-label={label}>
            {Object.entries(options).map(([v, name]) => (
              <button
                key={v}
                type="button"
                className={kind === "shape" ? "shapeChip " + v : undefined}
                aria-pressed={d[k] === v}
                style={
                  kind === "font" ? { fontFamily: fontFamily[v] } : undefined
                }
                onClick={() => change(k, v)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      ))}
      <button
        className="full"
        disabled={!current}
        onClick={() => update({ styles: rest })}
      >
        Reset {themes[doc.theme][0]}
      </button>
      <h3>Brand &amp; Chrome</h3>
      {Object.entries({ logo: "Header logo", favicon: "Tab icon" }).map(
        ([key, label]) => (
          <div key={key} className="imageField">
            <label>
              {label}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) =>
                  upload(e.target.files?.[0], (url) => update({ [key]: url }))
                }
              />
            </label>
            {imageSrc(a[key]) && (
              <>
                <img className="brandPreview" src={a[key]} alt={label} />
                <button
                  type="button"
                  onClick={(e) => {
                    const input = e.currentTarget
                      .closest(".imageField")
                      ?.querySelector('input[type="file"]');
                    if (input) input.value = "";
                    update({ [key]: "" });
                  }}
                >
                  Restore original {label.toLowerCase()}
                </button>
              </>
            )}
          </div>
        ),
      )}
      <label>
        Follow button text
        <input
          maxLength={16}
          value={a.followLabel ?? "Follow"}
          onChange={(e) => update({ followLabel: e.target.value })}
        />
      </label>
      <label>
        Footer text
        <input
          placeholder="Poplitically Correct"
          value={a.footerText || ""}
          onChange={(e) => update({ footerText: e.target.value })}
        />
      </label>
      <div className="switchCard">
        <label className="switchRow">
          <span>Keep header visible while scrolling</span>
          <span className={"iosSwitch" + (a.sticky ? " isOn" : "")}>
            <input
              type="checkbox"
              checked={!!a.sticky}
              onChange={(e) => update({ sticky: e.target.checked })}
            />
            <span className="iosSwitchThumb" aria-hidden="true" />
          </span>
        </label>
        <label className="switchRow">
          <span>Show listening &amp; social links in footer</span>
          <span
            className={"iosSwitch" + (a.footerLinks !== false ? " isOn" : "")}
          >
            <input
              type="checkbox"
              checked={a.footerLinks !== false}
              onChange={(e) => update({ footerLinks: e.target.checked })}
            />
            <span className="iosSwitchThumb" aria-hidden="true" />
          </span>
        </label>
      </div>
    </>
  );
}
