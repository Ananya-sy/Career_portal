// Shared by server and client components (so it must not be in a "use client" file).
// Built-in illustrated scenes live in web/public/media/*.svg and ship with the app,
// so nothing is loaded from other websites. To use your own photos instead, put the
// file in web/public/media/ and change the path here, e.g. team: "/media/team.jpg".
export const PHOTOS = {
  team: "/media/team.svg",
  workshop: "/media/workshop.svg",
  code: "/media/code.svg",
  collab: "/media/collab.svg",
  office: "/media/office.svg",
  meeting: "/media/meeting.svg",
  laptop: "/media/laptop.svg",
  desk: "/media/desk.svg",
};

// Optional looping background video for the hero, e.g. "/media/hero.mp4". Empty = no video.
export const HERO_VIDEO = "";

