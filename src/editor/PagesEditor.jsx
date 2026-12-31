import React from "react";
import { Plus, Trash2, ChevronRight } from "lucide-react";
import { duplicateSection, defaults, uid } from "../lib/model";
import { preset, pageUrl } from "../lib/navigation";

const key = () => uid("k");


export function Pages({ doc, edit, choose, openPage, tabBar }) {
  const pages = doc.pages || [];
  function createPage() {
    const slug = "new-page";
    let address = slug,
      i = 1;
    while (pages.some((p) => p.slug === address)) address = slug + "-" + ++i;
    const p = {
      _key: key(),
      _type: "customPage",
      slug: address,
      title: "New page",
      sections: [
        {
          _key: key(),
          _type: "story",
          ...defaults.story,
          body: "",
        },
      ],
    };
    edit({ pages: [...pages, p] });
    choose(p._key);
  }
  return (
    <>
      {tabBar}
      <div className="panelHeadRow">
        <h2>Pages</h2>
        <button type="button" className="addInline" onClick={createPage}>
          <Plus size={14} />
          New page
        </button>
      </div>
      <div className="pagesCard">
        {openPage && (
          <button
            type="button"
            className="pageRow"
            onClick={() => openPage("home")}
          >
            <span className="pageRowMeta">
              <span className="pageRowTitle">Homepage</span>
              <span className="pageRowSub">
                {(() => {
                  const n = doc.sections.filter((s) => !s.hidden).length;
                  return `/ · ${n} visible ${n === 1 ? "section" : "sections"}`;
                })()}
              </span>
            </span>
            <ChevronRight size={16} />
          </button>
        )}
        {pages.map((p) => (
          <button
            key={p._key}
            type="button"
            className="pageRow"
            onClick={() => choose(p._key)}
          >
            <span className="pageRowMeta">
              <span className="pageRowTitle">{p.title || "Untitled"}</span>
              <span className="pageRowSub">
                {(() => {
                  const n = p.sections?.length || 0;
                  return `${pageUrl(p)} · ${n} ${n === 1 ? "section" : "sections"}`;
                })()}
              </span>
            </span>
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
    </>
  );
}

export function PageSettings({ doc, edit, p, back, choose }) {
  const menu = doc.menu ?? preset;
  const inMenu = menu.some((row) => row.target === p._key);
  const slugify = (s) =>
    (s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  function update(patch) {
    if (
      patch.title !== undefined &&
      patch.slug === undefined &&
      (p.slug === "new-page" ||
        /^new-page-\d+$/.test(p.slug) ||
        p.slug === slugify(p.title))
    ) {
      const nextSlug = slugify(patch.title);
      if (
        nextSlug &&
        !doc.pages.some((other) => other !== p && other.slug === nextSlug)
      )
        patch = { ...patch, slug: nextSlug };
    }
    edit({
      pages: doc.pages.map((row) => (row === p ? { ...row, ...patch } : row)),
      menu: menu.map((row) =>
        patch.title !== undefined &&
        row.target === p._key &&
        row.label === p.title
          ? { ...row, label: patch.title }
          : row,
      ),
    });
  }
  return (
    <>
      <button className="backLink" onClick={back}>
        ← All pages
      </button>
      <label>
        Page title
        <input
          value={p.title}
          onChange={(e) => update({ title: e.target.value })}
        />
      </label>
      <label>
        Web address (URL)
        <input
          value={p.slug}
          onChange={(e) =>
            update({
              slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-"),
            })
          }
        />
      </label>
      <p className="quietHint">
        {pageUrl(p)} · Changing this breaks old links.
      </p>
      <label className="toggle">
        <input
          type="checkbox"
          checked={inMenu}
          onChange={(ev) =>
            edit({
              menu: ev.target.checked
                ? [
                    ...menu,
                    {
                      _key: key(),
                      _type: "menuLink",
                      target: p._key,
                      label: p.title || "Page",
                    },
                  ]
                : menu.filter((row) => row.target !== p._key),
            })
          }
        />{" "}
        Show in header menu
      </label>
      <button
        className="full"
        onClick={() => {
          let slug = p.slug + "-copy",
            i = 1;
          while (doc.pages.some((v) => v.slug === slug))
            slug = p.slug + "-copy-" + ++i;
          const copy = {
            ...p,
            _key: key(),
            title: p.title + " copy",
            slug,
            sections: p.sections.map(duplicateSection),
          };
          edit({ pages: [...doc.pages, copy] });
          if (choose) choose(copy._key);
          else back();
        }}
      >
        Duplicate page
      </button>
      <button
        className="remove full"
        onClick={() => {
          if (confirm("Delete this page and all its sections?")) {
            edit({
              pages: doc.pages.filter((row) => row !== p),
              menu: menu.filter((row) => row.target !== p._key),
            });
            back();
          }
        }}
      >
        <Trash2 />
        Delete page
      </button>
    </>
  );
}
