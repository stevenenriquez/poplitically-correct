import React from "react";
import { Check, Copy, RotateCcw, Trash2 } from "lucide-react";
import {
  modules,
  defaults,
  safe,
  visible,
  imageSrc,
  duplicateSection,
} from "../lib/model";
import { catalog } from "../lib/catalog";
import EntryEditor from "./EntryEditor";
import { SectionLayout } from "./DesignEditor";

export default function SectionForm({
  doc,
  item,
  list,
  baseline,
  episodes,
  page,
  edit,
  replace,
  go,
  focus,
  upload,
}) {
  function field([key, label]) {
    const value = item[key] ?? "",
      set = (v) => replace(page, { [key]: v });
    const common = {
      "data-property": key,
      value,
      onChange: (e) => set(e.target.value),
    };
    if (key === "image") {
      const defaultImage = defaults[item._type]?.image;
      const clearInput = (e) => {
        const input = e.currentTarget
          .closest(".imageField")
          ?.querySelector('input[type="file"]');
        if (input) input.value = "";
      };
      return (
        <div key={key} className="imageField">
          <label>
            {label}
            {imageSrc(value) && (
              <img className="fieldThumb" src={imageSrc(value)} alt="" />
            )}
            <input
              type="file"
              data-property="image"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => upload(e.target.files?.[0])}
            />
          </label>
          <div className="imageActions">
            {defaultImage && value !== defaultImage && (
              <button
                type="button"
                onClick={(e) => {
                  clearInput(e);
                  set(defaultImage);
                }}
              >
                <RotateCcw />
                {item._type === "hero"
                  ? "Use show artwork"
                  : "Use original image"}
              </button>
            )}
            {value && item._type !== "hero" && (
              <button
                type="button"
                className="remove"
                onClick={(e) => {
                  clearInput(e);
                  set("");
                }}
              >
                <Trash2 />
                Remove image
              </button>
            )}
          </div>
        </div>
      );
    }
    return (
      <label key={key}>
        {label}
        {key === "episode" ? (
          <select {...common}>
            <option value="">Always use newest</option>
            {episodes.map((e) => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </select>
        ) : key === "count" ? (
          <select value={value} onChange={(e) => set(Number(e.target.value))}>
            {[2, 4, 6, 8, 12].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        ) : key === "body" || (key === "title" && item._type === "hero") ? (
          <textarea rows={key === "body" ? 5 : 2} {...common} />
        ) : (
          <input
            type={key === "expires" ? "date" : key === "url" ? "url" : "text"}
            {...common}
          />
        )}
      </label>
    );
  }

  return (
    <>
      <h2>{modules[item._type][0]}</h2>
      <div className="entryActions">
        <button
          onClick={() => {
            const copy = duplicateSection(item);
            const sections = [...list];
            sections.splice(list.indexOf(item) + 1, 0, copy);
            edit({ sections });
            go(copy._key);
            focus(copy._key);
          }}
        >
          <Copy />
          Duplicate section
        </button>
        {baseline && (
          <button
            disabled={JSON.stringify(item) === JSON.stringify(baseline)}
            onClick={() =>
              edit({
                sections: list.map((s) => (s === item ? baseline : s)),
              })
            }
          >
            <RotateCcw />
            Revert section
          </button>
        )}
      </div>
      <div className="switchCard sectionToggleCard">
        <label className="switchRow">
          <span>Show this section</span>
          <span className={"iosSwitch" + (!item.hidden ? " isOn" : "")}>
            <input
              type="checkbox"
              checked={!item.hidden}
              onChange={() => {
                replace(page, { hidden: !item.hidden });
                focus(page);
              }}
            />
            <span className="iosSwitchThumb" aria-hidden="true" />
          </span>
        </label>
      </div>
      <SectionLayout
        item={item}
        doc={doc}
        set={(variant) => {
          replace(page, { variant });
          focus(page);
        }}
      />
      {item._type === "newsletter" && (
        <p role={!item.hidden && !safe(item.url) ? "alert" : undefined}>
          {!item.hidden && !safe(item.url)
            ? "Hidden on the live site until you enter a signup URL starting with https://."
            : "Add your newsletter provider’s signup link to display this section."}
        </p>
      )}
      {item.image && item._type !== "hero" && (
        <label>
          <input
            type="checkbox"
            checked={!!item.flipped}
            onChange={() => replace(page, { flipped: !item.flipped })}
          />{" "}
          Place image on the right
        </label>
      )}
      {item.expires && !item.hidden && !visible(item) && (
        <p>This announcement has expired.</p>
      )}
      {Object.entries(modules[item._type][1]).map(field)}
      {catalog[item._type] && (
        <EntryEditor
          episodes={episodes}
          section={item}
          update={(items) => replace(page, { items })}
          upload={upload}
          focus={focus}
        />
      )}
      <button className="add" onClick={() => go("home")}>
        <Check /> Done
      </button>
      <button
        className="full remove"
        onClick={() => {
          if (confirm("Remove this section?")) {
            edit({ sections: list.filter((s) => s !== item) });
            go("home");
          }
        }}
      >
        <Trash2 /> Remove section
      </button>
    </>
  );
}
