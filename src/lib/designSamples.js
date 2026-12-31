import { catalog, newEntries } from "./catalog";
import { defaults, initial } from "./model";
import episodes from "../data/episodes.json";
import { parts } from "./variants";

// This file belongs to the design gallery only. The editor imports style IDs,
// never these demonstrations or their links.
const sampleLink = "https://example.org/design-preview";
const cover = "/assets/cover.jpg",
  portrait = "/assets/host.png",
  logo = "/assets/PC Logo_Horizontal_RGB.png";
const videos = episodes
  .filter((e) => e.spotify?.playable && e.spotify?.poster)
  .slice(0, 3);
export const sampleEpisode = videos[0] || episodes[0];
export const placeholders = new Set([
  "newsletter",
  "reviews",
  "event",
  "sponsor",
  "merch",
  "support",
  "announcement",
  "contact",
  "resources",
  "story",
]);
const fields = {
  newsletter: { url: sampleLink, button: "Join the list" },
  sponsor: {
    title: "Support independent conversations",
    image: logo,
    body: "Independent commentary powered by partners who care about pop culture, media literacy and civic life.",
    button: "Meet our partner",
    url: sampleLink,
  },
  event: {
    title: "Poplitically Correct Live",
    body: "A live recording with Zach, followed by audience questions.",
    when: "Friday · 7 PM · Phoenix, AZ",
    url: sampleLink,
  },
  announcement: {
    title: "Send Zach a question for the next episode",
    url: sampleLink,
    button: "Ask a question",
  },
  guest: {
    title: sampleEpisode.title.replace(/^S\d+E\d+: /, ""),
    image: sampleEpisode.spotify?.poster || cover,
    episode: sampleEpisode.id,
    body: sampleEpisode.notes.split(/(?<=[.!?])\s/)[0],
  },
  story: {
    title: "Behind the microphone",
    label: "A note from Zach",
    body: "Take a look at what happens between choosing a topic and recording an episode.",
    button: "Read the story",
    image: portrait,
    url: sampleLink,
  },
  collection: { title: "Music & pop culture" },
  photos: { title: "From the studio" },
};
const rows = {
  videos: videos.map((e) => ({
    name: e.title,
    image: e.spotify.poster,
    url: "https://open.spotify.com/episode/" + e.spotify.id,
  })),
  directory: videos.map((e) => ({
    name: e.title.replace(/^S\d+E\d+: /, ""),
    appearances: [e.id],
  })),
  reviews: [
    {
      name: "Jordan M. · Apple Podcasts",
      rating: "5",
      body: "I put this on for the pop culture and stayed for the politics.",
    },
    {
      name: "Elena R. · Spotify",
      rating: "5",
      body: "The conversation always follows me into the group chat.",
    },
    {
      name: "Marcus T. · Apple Podcasts",
      rating: "5",
      body: "It feels like catching up with a friend who did the reading.",
    },
  ],
  photos: [
    { image: portrait, name: "Zach Rosas", body: "Meet the host" },
    { image: cover, name: "Poplitically Correct cover", body: "The cover art" },
    ...videos
      .slice(0, 1)
      .map((e) => ({ image: e.spotify.poster, name: e.title, body: e.title })),
  ],
  faq: [
    {
      name: "Where can I listen?",
      body: "Play an episode here or choose Spotify, Apple Podcasts or iHeartRadio using Listen on.",
    },
    {
      name: "Can I watch the conversations?",
      body: "Yes. Open Watch for episodes available on video.",
    },
    {
      name: "How do I save an episode?",
      body: "Tap the heart beside an episode. Your favorites stay in this browser.",
    },
    {
      name: "Can I share a specific moment?",
      body: "Open the episode while playing it and choose Share current time.",
    },
  ],
  contact: [
    {
      name: "Pitch a guest",
      body: "Tell us who we should hear from next.",
      url: sampleLink,
    },
    {
      name: "Press inquiries",
      body: "Interviews, media requests and booking.",
      url: sampleLink,
    },
  ],
  resources: [
    {
      name: "The episode reading list",
      body: "Articles referenced in this week’s conversation.",
      url: sampleLink,
    },
    {
      name: "Explore the topic",
      body: "Further listening and background.",
      url: sampleLink,
    },
  ],
  merch: [
    { name: "Show art print", image: cover, price: "$20", url: sampleLink },
    {
      name: "Logo sticker",
      image: "/assets/PC Logo_Vertical_RGB.png",
      price: "$4",
      url: sampleLink,
    },
  ],
  support: [
    {
      name: "Become a member",
      body: "Join the listener community and get bonus episodes.",
      url: sampleLink,
    },
    {
      name: "Leave a tip",
      body: "Make a one-time contribution to the show.",
      url: sampleLink,
    },
  ],
  stats: [
    { name: "Episodes", value: String(episodes.length) },
    {
      name: "Seasons",
      value: String(
        new Set(
          episodes.map((e) => e.title.match(/^S(\d+)/)?.[1]).filter(Boolean),
        ).size,
      ),
    },
    {
      name: "Video episodes",
      value: String(episodes.filter((e) => e.spotify?.video).length),
    },
  ],
};
export function samples() {
  return Object.fromEntries(
    parts
      .filter((type) => defaults[type])
      .map((type) => {
        const s = {
          _type: type,
          _key: type,
          ...defaults[type],
          ...fields[type],
        };
        if (catalog[type]) {
          const entries = rows[type]?.length
            ? rows[type]
            : newEntries(type, episodes);
          s.items = entries.map((v, i) => ({
            ...v,
            _type: type + "Entry",
            _key: type + "-" + i,
          }));
        }
        return [type, s];
      }),
  );
}
export const previewSite = {
  ...initial,
  sections: initial.sections.filter((s) => !s.hidden),
};
