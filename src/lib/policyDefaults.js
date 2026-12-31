export const defaultPolicy = {
  _type: "privacyPolicy",
  title: "Privacy policy",
  updated: "2026-12-13",
  email: "",
  intro:
    "You can browse Poplitically Correct and listen to episodes without creating an account. Here’s what happens when you visit, play an episode or get in touch.",
  sections: [
    [
      "visit",
      "When you visit",
      "Your browser sends our web host your IP address, browser details and the page you request. Our content delivery service receives similar information. These services may keep logs to deliver pages, troubleshoot problems and keep the site secure. How long they keep logs depends on their settings and policies.",
    ],
    [
      "audio",
      "When you listen",
      "Pressing Play connects your browser to Spotify’s podcast hosting service and its delivery partners. They receive your IP address, device information and the episode you request. They may use this information to stream audio and measure listening.\n\nSpotify may receive your IP address when we load video thumbnails. If you start an embedded video, your browser connects to Spotify or YouTube to play it. The video service receives your IP address and information about your browser and the video you selected. If you follow a link to a listening app, shop, membership service or social network, that service’s privacy policy applies there.",
    ],
    [
      "storage",
      "Cookies and tracking",
      "The site doesn’t use advertising cookies or track your browsing across websites. It works the same way whether or not your browser sends a Do Not Track signal. This browser stores your favorites, recently played episodes and listening positions so you can pick up where you left off. You can remove them by clearing this site’s data in your browser.",
    ],
    [
      "newsletter",
      "Newsletter and messages",
      "If you use a newsletter signup link, the signup service collects the information you enter so the show can send you updates. You can unsubscribe using the link in those emails. If you contact us, we use your message and contact details to respond.",
    ],
    [
      "contact",
      "Your choices",
      "Contact us below to ask what information we have about you, request a copy, correct it or ask us to delete it. We may need to verify your request. Please leave sensitive details out of your first message.",
    ],
    [
      "changes",
      "Changes to this policy",
      "We’ll post changes on this page and update the date at the top.",
    ],
  ].map(([_key, heading, body]) => ({
    _key,
    _type: "policySection",
    heading,
    body,
  })),
};
export const policyFor = (doc) => ({ ...defaultPolicy, ...doc.privacy });
