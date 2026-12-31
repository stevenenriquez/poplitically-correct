import React, { useState } from "react";
import {
  ChevronUp,
  ChevronDown,
  ChevronRight,
  Plus,
  Trash2,
} from "lucide-react";
import { modules, uid } from "../lib/model";
import { preset, navUrl } from "../lib/navigation";

const key = () => uid("k");

function sectionOptionLabel(s) {
  const typeName = modules[s._type][0];
  const secTitle = (s.title || s.label || "").trim();
  if (!secTitle) return typeName;
  const a = typeName.toLowerCase();
  const b = secTitle.toLowerCase();
  if (
    a === b ||
    a.includes(b) ||
    b.includes(a) ||
    a.startsWith(b.replace(/s$/, ""))
  )
    return typeName;
  return `${typeName} · ${secTitle}`;
}

function destinationSummary(doc, row) {
  if (row.target === "home") return "Home";
  if (row.target === "watch") return "Watch";
  if (row.target === "privacy") return "Privacy policy";
  if (row.target === "external") {
    const raw = (row.url || "").trim();
    if (!raw) return "Add website URL";
    return raw.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  }
  const page = (doc.pages || []).find((p) => p._key === row.target);
  if (page) return page.title || "Untitled page";
  const sec = doc.sections.find((s) => s._key === row.target);
  if (sec) return sectionOptionLabel(sec);
  return "Removed section";
}

export function Navigation({ doc, edit, tabBar }) {
  const menu = doc.menu ?? preset;
  const [openKey, setOpenKey] = useState(null);

  function update(row, patch) {
    edit({
      menu: menu.map((item) => (item === row ? { ...row, ...patch } : item)),
    });
  }
  function move(i, d) {
    const next = [...menu];
    next.splice(i + d, 0, ...next.splice(i, 1));
    edit({ menu: next });
  }
  function addLink() {
    const newKey = key();
    edit({
      menu: [
        ...menu,
        {
          _key: newKey,
          _type: "menuLink",
          target: "external",
          label: "New link",
          url: "",
        },
      ],
    });
    setOpenKey(newKey);
  }

  return (
    <>
      {tabBar}
      <div className="panelHeadRow">
        <h2>Header menu</h2>
        <button type="button" className="addInline" onClick={addLink}>
          <Plus size={14} />
          Add link
        </button>
      </div>

      {menu.length > 0 && (
        <div className="navPreviewBar" aria-label="Menu order preview">
          {menu.map((row) => {
            const visible = !!navUrl(doc, row);
            const active = openKey === row._key;
            return (
              <button
                key={row._key}
                type="button"
                className={
                  "navPreviewPill" +
                  (active ? " isActive" : "") +
                  (!visible ? " isHidden" : "")
                }
                onClick={() => setOpenKey(active ? null : row._key)}
              >
                {row.label || "Untitled"}
              </button>
            );
          })}
        </div>
      )}

      {menu.length > 5 && (
        <p className="quietHint">
          {menu.length} links — more than 5 may wrap on narrower desktop screens.
        </p>
      )}

      <div className="navList">
        {menu.map((row, i) => {
          const isOpen = openKey === row._key;
          const visible = !!navUrl(doc, row);
          return (
            <div
              className={"navItem" + (isOpen ? " isOpen" : "")}
              key={row._key}
            >
              <div className="navRow">
                <button
                  type="button"
                  className="navToggle"
                  aria-expanded={isOpen}
                  onClick={() => setOpenKey(isOpen ? null : row._key)}
                >
                  <span className="navMeta">
                    <span className="navLabel">
                      {row.label || "Untitled link"}
                    </span>
                    <span
                      className={"navDest" + (!visible ? " isHidden" : "")}
                    >
                      {!visible
                        ? "Hidden · " + destinationSummary(doc, row)
                        : destinationSummary(doc, row)}
                    </span>
                  </span>
                </button>
                <div className="navActions">
                  <button
                    type="button"
                    aria-label="Move link up"
                    title="Move link up"
                    disabled={!i}
                    onClick={() => move(i, -1)}
                  >
                    <ChevronUp size={16} />
                  </button>
                  <button
                    type="button"
                    aria-label="Move link down"
                    title="Move link down"
                    disabled={i === menu.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    <ChevronDown size={16} />
                  </button>
                  <button
                    type="button"
                    className={"navExpandBtn" + (isOpen ? " isOpen" : "")}
                    aria-label={isOpen ? "Close link details" : "Edit link"}
                    aria-expanded={isOpen}
                    onClick={() => setOpenKey(isOpen ? null : row._key)}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="navBody">
                  <label>
                    Menu label
                    <input
                      value={row.label}
                      placeholder="Link name"
                      onChange={(ev) => update(row, { label: ev.target.value })}
                    />
                  </label>
                  <label>
                    Destination
                    <select
                      value={row.target}
                      onChange={(ev) =>
                        update(row, { target: ev.target.value })
                      }
                    >
                      <optgroup label="Built-in pages">
                        <option value="home">Home</option>
                        <option value="watch">Watch</option>
                        <option value="privacy">Privacy policy</option>
                      </optgroup>
                      {(doc.pages || []).length > 0 && (
                        <optgroup label="Custom pages">
                          {(doc.pages || []).map((p) => (
                            <option key={p._key} value={p._key}>
                              {p.title}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      <optgroup label="Homepage sections">
                        {doc.sections.map((s) => (
                          <option key={s._key} value={s._key}>
                            {sectionOptionLabel(s)}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Other">
                        <option value="external">External link</option>
                        {!["home", "privacy", "watch", "external"].includes(
                          row.target,
                        ) &&
                          ![...doc.sections, ...(doc.pages || [])].some(
                            (s) => s._key === row.target,
                          ) && (
                            <option value={row.target}>Removed section</option>
                          )}
                      </optgroup>
                    </select>
                  </label>
                  {row.target === "external" && (
                    <label>
                      Website URL
                      <input
                        type="url"
                        placeholder="https://…"
                        value={row.url || ""}
                        onChange={(ev) => update(row, { url: ev.target.value })}
                      />
                    </label>
                  )}
                  {!visible && (
                    <p className="navHiddenNote">
                      Hidden on site until a valid destination is set.
                    </p>
                  )}
                  <div className="navBodyFoot">
                    <button
                      type="button"
                      className="navRemoveBtn"
                      onClick={() => {
                        edit({ menu: menu.filter((v) => v !== row) });
                        setOpenKey(null);
                      }}
                    >
                      <Trash2 size={14} />
                      Remove link
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

