import { useEffect, useState } from "react";
import { modules } from "./model";
import { find } from "./library";
import { parts, choice, partTitle, designName } from "./variants";
let connection;
async function transaction(key, fn) {
  connection ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("poplitically-editor", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("snapshots");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const db = await connection;
  return new Promise((resolve, reject) => {
    const tx = db.transaction("snapshots", "readwrite"),
      store = tx.objectStore("snapshots");
    const req = store.get(key);
    let result;
    req.onsuccess = () => {
      const data = req.result || { versions: [] };
      result = fn ? fn(data) : data;
      if (fn) store.put(result, key);
    };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error);
  });
}
export function useRecovery(client, doc, saved, dirty) {
  const config = client?.config();
  const key = config ? config.projectId + "-" + config.dataset : "demo";
  const [backup, set] = useState(null),
    [versions, list] = useState([]),
    [status, report] = useState("");
  const failed = () =>
    report("Browser backup unavailable. Save your work before leaving.");
  useEffect(() => {
    let ignore = false;
    transaction(key)
      .then((data) => {
        if (ignore) return;
        list(data.versions);
        set(data.draft || null);
      })
      .catch(failed);
    return () => {
      ignore = true;
    };
  }, [key]);
  useEffect(() => {
    if (!dirty || !doc || backup) return;
    report("Saving draft…");
    const id = setTimeout(() => {
      transaction(key, (data) => ({
        ...data,
        draft: { doc, time: Date.now(), base: saved?._rev },
      }))
        .then(() => report("Draft saved in browser"))
        .catch(failed);
    }, 400);
    return () => clearTimeout(id);
  }, [dirty, doc, backup, key, saved]);
  function dismiss() {
    set(null);
    transaction(key, (data) => ({ versions: data.versions })).catch(failed);
  }
  async function committed(previous) {
    set(null);
    try {
      const data = await transaction(key, (data) => ({
        versions: previous
          ? [{ doc: previous, time: Date.now() }, ...data.versions].slice(0, 8)
          : data.versions,
      }));
      list(data.versions);
      report("");
    } catch {
      failed();
    }
  }
  return { backup, versions, status, dismiss, committed };
}
export function differences(before, after) {
  if (!before) return ["Publish the starting website"];
  const changes = [];
  const changed = (a, b) => JSON.stringify(a) !== JSON.stringify(b);
  for (const [key, label] of Object.entries({
    theme: "Theme",

    links: "Listening and social links",
    menu: "Navigation",
    privacy: "Privacy policy",
    podcast: "Podcast settings",
    imports: "Feed imports",
  })) {
    if (changed(before[key], after[key])) changes.push(label);
  }
  const style = (doc) => {
    const { variants, _type, ...rest } = doc.appearance || {};
    return rest;
  };
  if (changed(style(before), style(after))) changes.push("Design");
  for (const type of parts) {
    const next = choice(after, type);
    if (choice(before, type) !== next)
      changes.push(partTitle(type) + " layout · " + designName(type, next));
  }
  for (const [key, label] of [
    ["sections", "Homepage"],
    ["pages", "Pages"],
    ["enhancements", "Episode details"],
  ]) {
    const a = before[key] || [],
      b = after[key] || [];
    if (!changed(a, b)) continue;
    const summary = [];
    for (const row of b) {
      const prior = a.find((v) => v._key === row._key);
      if (!changed(row, prior)) continue;
      summary.push(
        (prior ? "Edited " : "Added ") +
          (modules[row._type]?.[0] ||
            row.title ||
            (row.episode && find(row.episode, after)?.title) ||
            "episode"),
      );
    }
    const removed = a.filter((v) => !b.some((r) => r._key === v._key)).length;
    if (removed) summary.push("Removed " + removed);
    changes.push(label + " · " + (summary.join(", ") || "Changed order"));
  }
  return changes;
}
