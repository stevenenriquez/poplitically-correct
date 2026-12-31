import { parts, letters } from "./src/lib/variants";
import { catalog } from "./src/lib/catalog";
const entries = Object.entries(catalog).map(([key, spec]) => ({
  name: key + "Entry",
  title: spec.unit,
  type: "object",
  fields: Object.entries(spec.fields).map(([name, title]) =>
    name === "appearances"
      ? { name, title, type: "array", of: [{ type: "string" }] }
      : { name, title, type: name === "body" ? "text" : "string" },
  ),
}));
import React from "react";
import { defineConfig, useClient } from "sanity";
import Editor from "./src/editor/Editor";
import { links, modules, themes } from "./src/lib/model";
const types = Object.entries(modules).map(([name, [title, fields]]) => ({
  name,
  title,
  type: "object",
  fields: [
    ...Object.entries(fields).map(([name, title]) => ({
      name,
      title,
      type:
        { body: "text", count: "number", expires: "date" }[name] || "string",
    })),
    ...(catalog[name]
      ? [{ name: "items", type: "array", of: [{ type: name + "Entry" }] }]
      : []),
    { name: "hidden", type: "boolean" },
    { name: "parked", type: "boolean" },
    { name: "flipped", type: "boolean" },
    { name: "variant", type: "string", options: { list: letters } },
  ],
}));
function Website() {
  const client = useClient({ apiVersion: "2025-02-19" });
  return (
    <div style={{ height: "100%", overflow: "hidden" }}>
      <Editor client={client} />
    </div>
  );
}
export default defineConfig({
  name: "poplitically",
  title: "Poplitically Correct",
  projectId: process.env.SANITY_STUDIO_PROJECT_ID,
  dataset: process.env.SANITY_STUDIO_DATASET || "production",
  basePath: "/admin",
  tools: [{ name: "website", title: "Website", component: Website }],
  schema: {
    types: [
      ...types,
      ...entries,
      {
        name: "moduleStyles",
        type: "object",
        fields: parts.map((name) => ({
          name,
          type: "string",
          options: { list: letters },
        })),
      },
      {
        name: "themeStyle",
        type: "object",
        fields: [
          "paper",
          "ink",
          "primary",
          "accent",
          "heading",
          "body",
          "shape",
          "spacing",
        ].map((name) => ({ name, type: "string" })),
      },
      {
        name: "savedLook",
        type: "object",
        fields: [
          { name: "name", type: "string" },
          { name: "theme", type: "string" },
          { name: "style", type: "themeStyle" },
          { name: "variants", type: "moduleStyles" },
        ],
      },
      {
        name: "appearanceOptions",
        type: "object",
        fields: [
          { name: "styles", type: "array", of: [{ type: "themeStyle" }] },
          { name: "presets", type: "array", of: [{ type: "savedLook" }] },
          { name: "variants", type: "moduleStyles" },
          ...["logo", "favicon", "followLabel", "footerText"].map((name) => ({
            name,
            type: "string",
          })),
          { name: "footerLinks", type: "boolean" },
          { name: "sticky", type: "boolean" },
        ],
      },
      {
        name: "rssEpisode",
        type: "object",
        fields: [
          ...["id", "title", "audio", "date"].map((name) => ({
            name,
            type: "string",
          })),
          { name: "notes", type: "text" },
          { name: "duration", type: "number" },
          { name: "explicit", type: "boolean" },
        ],
      },
      {
        name: "podcastOptions",
        type: "object",
        fields: ["detect", "explicit", "numbers", "favorites", "resume"].map(
          (name) => ({ name, type: "boolean" }),
        ),
      },
      {
        name: "customPage",
        type: "object",
        fields: [
          { name: "title", type: "string" },
          { name: "slug", type: "string" },
          {
            name: "sections",
            type: "array",
            of: types.map(({ name }) => ({ type: name })),
          },
        ],
      },
      {
        name: "menuLink",
        type: "object",
        fields: ["label", "target", "url"].map((name) => ({
          name,
          type: "string",
        })),
      },
      {
        name: "episodeExtra",
        type: "object",
        fields: [
          { name: "hideVideo", type: "boolean" },
          ...[
            "episode",
            "topics",
            "image",
            "video",
            "sponsor",
            "sponsorUrl",
          ].map((name) => ({ name, type: "string" })),
          ...["intro", "transcript", "chapters", "resources"].map((name) => ({
            name,
            type: "text",
          })),
          { name: "related", type: "array", of: [{ type: "string" }] },
        ],
      },
      {
        name: "policySection",
        type: "object",
        fields: [
          { name: "heading", type: "string" },
          { name: "body", type: "text" },
        ],
      },
      {
        name: "privacyPolicy",
        type: "object",
        fields: [
          { name: "title", type: "string" },
          { name: "updated", type: "date" },
          { name: "email", type: "string" },
          { name: "intro", type: "text" },
          { name: "sections", type: "array", of: [{ type: "policySection" }] },
        ],
      },
      {
        name: "platformLinks",
        type: "object",
        fields: Object.entries(links).map(([name, title]) => ({
          name,
          title,
          type: "url",
        })),
      },
      {
        name: "podcastSite",
        title: "Website",
        type: "document",
        fields: [
          {
            name: "theme",
            type: "string",
            options: {
              list: Object.entries(themes).map(([value, [title]]) => ({
                title,
                value,
              })),
            },
          },
          { name: "imports", type: "array", of: [{ type: "rssEpisode" }] },
          { name: "podcast", type: "podcastOptions" },
          { name: "appearance", type: "appearanceOptions" },
          { name: "links", type: "platformLinks" },
          { name: "privacy", type: "privacyPolicy" },
          { name: "pages", type: "array", of: [{ type: "customPage" }] },
          { name: "menu", type: "array", of: [{ type: "menuLink" }] },
          {
            name: "enhancements",
            type: "array",
            of: [{ type: "episodeExtra" }],
          },
          {
            name: "sections",
            type: "array",
            of: types.map(({ name }) => ({ type: name })),
          },
        ],
      },
    ],
  },
});
