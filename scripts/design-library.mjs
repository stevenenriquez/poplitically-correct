// Build a portable review file from the same components as /designs/.
// Do not load a Sanity snapshot, browser storage or environment-specific content.
import { build } from "vite";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const entry = resolve("standalone-gallery.jsx");
const result = await build({
  configFile: false,
  envDir: false,
  publicDir: false,
  plugins: [
    {
      name: "design-library",
      resolveId(id) {
        if (id === entry) return entry;
      },
      load(id) {
        if (id === entry)
          return `
        import React from 'react';
        import {createRoot} from 'react-dom/client';
        import DesignGallery from './src/editor/DesignGallery.jsx';
        createRoot(document.getElementById('gallery')).render(<DesignGallery />);
      `;
      },
    },
  ],
  build: {
    write: false,
    assetsInlineLimit: Infinity,
    cssCodeSplit: false,
    rolldownOptions: {
      onwarn(warn, log) {
        if (warn.code !== "MODULE_LEVEL_DIRECTIVE") log(warn);
      },
      input: entry,
      output: { format: "iife" },
    },
  },
});
const css = result.output.find((x) => x.fileName.endsWith(".css")).source;
let js = result.output.find((x) => x.type === "chunk").code;
const images = {};
for (const [, path] of js.matchAll(
  /["'`](\/assets\/[\w .-]+\.(?:jpg|png))["'`]/g,
)) {
  if (images[path]) continue;
  const buffer = await readFile("public" + path);
  images[path] =
    "data:image/" +
    (path.endsWith(".jpg") ? "jpeg" : "png") +
    ";base64," +
    buffer.toString("base64");
}
if (!images["/assets/cover.jpg"]) throw new Error("Missing cover artwork");
js = js.replace(
  /["'`](\/assets\/[\w .-]+\.(?:jpg|png))["'`]/g,
  (_, path) => `embeddedArt[${JSON.stringify(path)}]`,
);
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Poplitically Correct • Design library</title><style>body{margin:0}${css}</style></head><body><div id="gallery"></div><script id="library">const embeddedArt=${JSON.stringify(images)};\n${js.replace(/<\/script/gi, "<\\/script")}</script></body></html>`;
await mkdir("docs", { recursive: true });
await writeFile("docs/design-library.html", html);
console.log(
  "Saved docs/design-library.html",
  Math.round(html.length / 1024),
  "KB",
);
