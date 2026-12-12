Images for the careers site
===========================
These pictures ship with the app (no internet needed):

  team.svg      Photo mosaic (big tile)
  workshop.svg  Photo mosaic
  code.svg      Photo mosaic
  collab.svg    Photo mosaic (wide tile)
  meeting.svg   "Life at Techforcz" card 1
  laptop.svg    "Life at Techforcz" card 2
  desk.svg      "Life at Techforcz" card 3
  office.svg    Hero background (faint) and the bottom "Don't see the right role?" banner

Use your own team photos
------------------------
1. Copy your photo into this folder, e.g.  team.jpg  (landscape, about 1600x1000, under 500 KB).
2. Open  web/src/lib/media.ts  and change the matching line in PHOTOS,
   e.g.  team: "/media/team.svg"  ->  team: "/media/team.jpg"
3. Save. The page updates by itself while "npm run dev" is running.

Hero video (optional)
---------------------
Put a short silent looping video here named  hero.mp4  (1920x1080, under ~5 MB),
then in web/src/lib/media.ts set:  export const HERO_VIDEO = "/media/hero.mp4";
Free videos: pexels.com/videos or coverr.co
