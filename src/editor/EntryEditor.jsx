import React, { useState } from "react";
import { Plus, ChevronDown, ChevronUp, Trash2, Search, X } from "lucide-react";
import { catalog, entry, entryIssue, moduleGroups } from "../lib/catalog";
import { modules, imageSrc } from "../lib/model";

export function SectionPicker({ add }) {
  const [query, set] = useState("");
  const matches = Object.entries(moduleGroups)
    .map(([name, keys]) => [
      name,
      keys.filter((k) =>
        modules[k][0].toLowerCase().includes(query.trim().toLowerCase()),
      ),
    ])
    .filter(([, keys]) => keys.length);
  return (
    <>
      <h2>Add section</h2>
      <div className="epSheetSearch secPickSearch">
        <Search size={15} className="epSheetSearchIcon" />
        <input
          type="search"
          inputMode="search"
          aria-label="Find a section"
          placeholder="Search all sections…"
          value={query}
          onChange={(e) => set(e.target.value)}
        />
        {query && (
          <button
            type="button"
            className="epSheetClear"
            aria-label="Clear search"
            onClick={() => set("")}
          >
            <X size={12} />
          </button>
        )}
      </div>
      {!matches.length && <p className="quietHint">No matching sections.</p>}
      {matches.map(([name, keys]) => (
        <div className="edGroup" key={name}>
          <h3>{name}</h3>
          <div className="secPickCard">
            {keys.map((k) => (
              <button key={k} className="full" onClick={() => add(k)}>
                <span aria-hidden className={"mini mini-" + k}>
                  <i />
                  <i />
                  <i />
                </span>
                {modules[k][0]}
                <Plus size={16} />
              </button>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

function EntryField({ episodes, name, label, item, set, required, upload }) {
  const value = item[name] || "";
  const props = {
    "data-property": name,
    value,
    onChange: (e) => set(e.target.value),
  };
  if (name === "appearances") {
    const ids = item.appearances || [];
    return (
      <details>
        <summary>Episodes ({ids.length})</summary>
        <div className="edEpisodes">
          {episodes.map((e) => (
            <label key={e.id}>
              <input
                type="checkbox"
                checked={ids.includes(e.id)}
                onChange={(ev) =>
                  set(
                    ev.target.checked
                      ? [...ids, e.id]
                      : ids.filter((id) => id !== e.id),
                  )
                }
              />
              {e.title}
            </label>
          ))}
        </div>
      </details>
    );
  }
  return (
    <div className={name === "image" ? "imageField" : undefined}>
      <label>
        {label}
        {required ? " *" : ""}
        {name === "image" ? (
          <>
            {imageSrc(value) && (
              <img className="fieldThumb" src={imageSrc(value)} alt="" />
            )}
            <input
              type="file"
              data-property="image"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => upload(e.target.files?.[0], set)}
            />
          </>
        ) : name === "body" ? (
          <textarea rows={4} {...props} />
        ) : name === "episode" ? (
          <select {...props}>
            <option value="">
              {required ? "Choose an episode" : "No episode link"}
            </option>
            {episodes.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </select>
        ) : name === "rating" ? (
          <div className="starPicker" role="group" aria-label="Star rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={n + " stars"}
                aria-pressed={Number(value) >= n}
                onClick={() => set(Number(value) === n ? "" : String(n))}
              >
                ★
              </button>
            ))}
          </div>
        ) : (
          <input
            type={name === "url" ? "url" : name === "email" ? "email" : "text"}
            {...props}
          />
        )}
      </label>
      {name === "image" && value && (
        <div className="imageActions">
          <button
            type="button"
            className="remove"
            onClick={(e) => {
              const input = e.currentTarget
                .closest(".imageField")
                ?.querySelector('input[type="file"]');
              if (input) input.value = "";
              set("");
            }}
          >
            Remove image
          </button>
        </div>
      )}
    </div>
  );
}
export default function EntryEditor({
  episodes,
  section,
  update,
  upload,
  focus,
}) {
  const { items, _type: type } = section;
  const spec = catalog[type];
  const [opened, open] = useState(items.length === 1 ? items[0]._key : null);
  function reveal(key) {
    open(key);
    focus(key);
  }
  function move(i, d) {
    const next = [...items];
    next.splice(i + d, 0, ...next.splice(i, 1));
    update(next);
    focus(items[i]._key);
  }
  return (
    <div className="edEntries">
      {type === "contact" && (
        <p className="quietHint">
          Email addresses appear publicly on the site.
        </p>
      )}
      {items.map((item, i) => {
        const key = item._key,
          issue = entryIssue(type, item);
        const title =
          item.name ||
          episodes.find((e) => e.id === item.episode)?.title ||
          "New " + spec.unit;
        return (
          <div className="edEntry" key={key} data-entry={key}>
            <div className="edEntryBar">
              <button
                aria-expanded={opened === key}
                onClick={() => reveal(opened === key ? null : key)}
              >
                <span>
                  {i + 1}. {title}
                </span>
              </button>
              <button
                title="Move entry up"
                disabled={!i}
                onClick={() => move(i, -1)}
              >
                <ChevronUp />
              </button>
              <button
                title="Move entry down"
                disabled={i === items.length - 1}
                onClick={() => move(i, 1)}
              >
                <ChevronDown />
              </button>
            </div>
            {issue && <p>{issue}</p>}
            {opened === key && (
              <>
                {Object.entries(spec.fields).map(([name, label]) => (
                  <EntryField
                    episodes={episodes}
                    key={name}
                    name={name}
                    label={label}
                    required={spec.required.includes(name)}
                    item={item}
                    upload={upload}
                    set={(v) =>
                      update(
                        items.map((row) =>
                          row === item ? { ...row, [name]: v } : row,
                        ),
                      )
                    }
                  />
                ))}
                <button
                  className="remove full"
                  onClick={() => {
                    if (confirm("Remove this " + spec.unit + "?")) {
                      update(items.filter((row) => row !== item));
                      open(null);
                    }
                  }}
                >
                  <Trash2 />
                  Remove {spec.unit}
                </button>
              </>
            )}
          </div>
        );
      })}
      <button
        className="full"
        onClick={() => {
          const row = entry(type);
          update([...items, row]);
          reveal(row._key);
        }}
      >
        <Plus />
        Add {spec.unit}
      </button>
    </div>
  );
}
