// The editor, Sanity schema and preview use the same entry definitions.
const episode = "Episode",
  image = "Photo",
  body = "Description",
  url = "Destination URL";
const pick = { episode, body: "Why listen?" };
export const catalog = {
  starter: {
    name: "Start here",
    title: "New to the show?",
    unit: "pick",
    fields: pick,
    required: ["episode"],
  },
  collection: {
    name: "Episode collection",
    title: "Pop culture and music",
    unit: "episode",
    fields: { episode, body: "Listening note" },
    required: ["episode"],
  },
  directory: {
    name: "Featured guest directory",
    title: "Meet the guests",
    unit: "guest",
    fields: {
      name: "Guest name",
      image,
      body: "Biography",
      url: "Social or website URL",
      appearances: "Episodes",
    },
    required: ["name"],
  },
  videos: {
    name: "Video gallery",
    title: "Watch the show",
    unit: "video",
    fields: {
      name: "Video title",
      url: "YouTube URL or Spotify episode",
      image: "Cover image",
      body: "Caption",
    },
    required: ["name", "url"],
  },
  reviews: {
    name: "Listener reviews",
    title: "What listeners say",
    unit: "review",
    fields: {
      body: "Review",
      name: "Reviewer",
      rating: "Stars",
      url: "Original review URL",
    },
    required: ["body", "name"],
  },
  quotes: {
    name: "Quote spotlight",
    title: "In their words",
    unit: "quote",
    fields: { body: "Quote", name: "Attribution", episode },
    required: ["body", "name"],
  },
  resources: {
    name: "Resource list",
    title: "Further reading",
    unit: "resource",
    fields: { name: "Resource title", url, body: "Notes", episode },
    required: ["name", "url"],
  },
  photos: {
    name: "Photo gallery",
    title: "Behind the scenes",
    unit: "photo",
    fields: { image, name: "Image description", body: "Caption" },
    required: ["image", "name"],
  },
  faq: {
    name: "FAQ",
    title: "Frequently asked questions",
    unit: "question",
    fields: { name: "Question", body: "Answer", url: "More information URL" },
    required: ["name", "body"],
  },
  contact: {
    name: "Contact",
    title: "Get in touch",
    unit: "contact",
    fields: {
      name: "Purpose",
      email: "Public email",
      url: "Contact page URL",
      body,
    },
    required: ["name"],
  },
  merch: {
    name: "Merchandise",
    title: "Shop the show",
    unit: "product",
    fields: {
      name: "Product name",
      image,
      price: "Price with currency",
      url: "Product URL",
      body,
    },
    required: ["name", "url"],
  },
  support: {
    name: "Support the show",
    title: "Support the show",
    unit: "option",
    fields: { name: "Button text", body, url: "Support or membership URL" },
    required: ["name", "url"],
  },
  stats: {
    name: "Statistics",
    title: "By the numbers",
    unit: "statistic",
    fields: { value: "Value", name: "Label" },
    required: ["name", "value"],
  },
  pressKit: {
    name: "Press kit",
    title: "Press & media",
    unit: "link",
    fields: {
      name: "File or article title",
      url: "Public file or article URL",
      body,
    },
    required: ["name", "url"],
  },
};
export const moduleGroups = {
  "Listen & discover": [
    "hero",
    "feature",
    "episodes",
    "starter",
    "collection",
    "videos",
  ],
  "People & stories": [
    "about",
    "host",
    "guest",
    "directory",
    "story",
    "quotes",
    "resources",
    "photos",
  ],
  Community: [
    "newsletter",
    "announcement",
    "event",
    "reviews",
    "faq",
    "contact",
  ],
  "Business & press": ["sponsor", "merch", "support", "stats", "pressKit"],
};
export function uid(prefix = "k") {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")
    return prefix + crypto.randomUUID().replaceAll("-", "");
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.getRandomValues === "function"
  ) {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    return (
      prefix +
      Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
    );
  }
  return (
    prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
  );
}
export const entry = (type, values = {}) => ({
  _type: type + "Entry",
  _key: uid("i"),
  ...values,
});
export function newEntries(type, episodes) {
  const picks = (prefixes) =>
    prefixes
      .map((p) => episodes.find((e) => e.title.startsWith(p + ":")))
      .filter(Boolean);
  const items = {
    starter: picks(["S1E1", "S1E2", "S2E10"]).map((e) => ({ episode: e.id })),
    collection: picks(["S1E3", "S1E5", "S2E6"]).map((e) => ({ episode: e.id })),
    directory: picks(["S3E6", "S3E5", "S3E4"]).map((e) => ({
      name: e.title.split(": ")[1],
      appearances: [e.id],
    })),
    faq: [
      {
        name: "Where can I listen?",
        body: "Play an episode here or use the Follow menu to choose your podcast app.",
      },
    ],
    photos: [
      { image: "/assets/host.png", name: "Host Zach Rosas" },
      {
        image: "/assets/cover.jpg",
        name: "Poplitically Correct podcast artwork",
      },
    ],
    quotes: [
      {
        body: "Everything is political, even your favorite Netflix show.",
        name: "Poplitically Correct",
      },
    ],
    pressKit: [
      { name: "Podcast artwork", url: "/assets/cover.jpg" },
      { name: "Host portrait", url: "/assets/host.png" },
    ],
    stats: [
      { name: "Episodes", value: String(episodes.length) },
      {
        name: "Seasons",
        value: String(
          new Set(
            episodes.map((e) => e.title.match(/^S(\d+)E/)?.[1]).filter(Boolean),
          ).size,
        ),
      },
    ],
  }[type];
  return (items?.length ? items : [{}]).map((values) => entry(type, values));
}
export function linkFor(url) {
  if (url === "/assets/cover.jpg" || url === "/assets/host.png") return url;
  try {
    const parsed = new URL(url);
    if (/^https?:\/\//i.test(url) && !parsed.username && !parsed.password)
      return parsed.href;
  } catch {}
}
export function videoId(url) {
  try {
    const u = new URL(linkFor(url));
    const host = u.hostname.replace(/^(www|m)\./, "");
    const id =
      host === "youtu.be"
        ? u.pathname.slice(1)
        : host === "youtube.com" || host === "youtube-nocookie.com"
          ? u.pathname === "/watch"
            ? u.searchParams.get("v")
            : u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1]
          : null;
    if (id && /^[\w-]{11}$/.test(id)) return id;
  } catch {}
}
export const validMail = (email) =>
  /^[^\s@?#]+@[^\s@?#]+\.[^\s@?#]+$/.test(email);
export function entryIssue(type, item) {
  const spec = catalog[type];
  for (const key of spec.required)
    if (!item[key]?.trim())
      return "Add " + spec.fields[key].toLowerCase() + ".";
  if (type === "videos" && !supportedVideo(item.url))
    return "Use a YouTube video or Spotify episode link.";
  if (item.url && !linkFor(item.url)) return "Check the full website address.";
  if (item.email && !validMail(item.email)) return "Check the email address.";
  if (type === "contact" && !item.email && !item.url)
    return "Add an email or contact page.";
}

export function spotifyId(url) {
  return url?.match(
    /^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?episode\/([a-zA-Z0-9]{22})(?:[/?#].*)?$/i,
  )?.[1];
}
export const supportedVideo = (url) => videoId(url) || spotifyId(url);
