# Home page redesign: concept brief

Static HTML/CSS mockups (no build step, Node is not installed) for Obadiah Bernstein's portfolio, obadiah.dev.
The real site is Next.js + Tailwind in this repo; the chosen concept gets ported later. Do NOT edit anything under `src/` or `public/`.

## What the owner said
- Current site: flat muddy beige background (#D9D3C8), a spinning 3D carousel of headshots, bubbly rounded cards with soft
  shadows and pill-shaped tag chips. He finds it weird and "AI generated". It was made in a rush.
- Wants: "subtle, polished and personal", a retro vibe, "warm 1970s tones".
- Reference images he sent: (1) a four-swatch paper-texture palette card: cream #FCFAEF, orange #FF6700, sand #DBD0BD,
  deep green #0C5446, with a bold geometric sans and an underlined "04"; (2) a 1970s wood-panelled cabin loft with a kilim
  rug; (3) an all-orange 1970s bathroom; (4) a "groovy 70s" palette: mustard #e19d25, orange #e17a25, red-orange #e14e25,
  brick #bd361e, tan #b37545, walnut #874725, espresso #422118; (5) a mid-century living room: walnut panelling, cream
  walls, cognac leather, an abstract black/teal print, an arc lamp.
- Home page changes: remove the headshot carousel; remove the album from the home page (it moves to the Projects page as
  a pinned project); feature his new bipedal droid project with its interactive 3D model, linking to a future article page.

## Hard rules
- No carousels. No pill chips. No soft drop shadows. No big rounded "bubble" cards (radius 0 to 4px at most).
  No gradients-as-decoration, no emoji, no stock icons, no glassmorphism. Nothing that looks like a template.
- Retro must stay subtle: it comes from colour, type and layout (print / hi-fi / signage references), not from
  flower patterns, sunbursts-everywhere or novelty fonts that hurt readability.
- Text contrast must pass WCAG AA. Body text 16px+. Works at 375px wide and at 1440px wide, no horizontal scroll.
- Only real content (below). Do not invent facts, jobs, quotes, stats, dates or testimonials. No lorem ipsum.
- Fonts from Google Fonts via <link>. Plain CSS in a <style> block or one css file per concept. Minimal JS.
- Write in plain words; sentence case for headings unless your concept has a deliberate reason.

## Deliverables (per concept, in your own folder `design-concepts/<letter>/`)
1. `index.html`: the home page.
2. `projects.html`: the Projects page, showing the pinned album project at the top, then the four categories with
   a handful of real projects each (enough to judge the card/list style; you need not list all 30).
Shared header/nav on both: Home (name), Projects, About, Resume, Contact. Link index <-> projects so it can be clicked through.
Other links can be `#`.

The pages are served from the repo root at http://127.0.0.1:4321/, so from `design-concepts/<letter>/index.html`:
- site images: `../../public/...` (e.g. `../../public/projects/capstone/FobsInChargingStation.jpg`)
- Droid 3D model: `../assets/droid.glb` (being exported now; assume it will exist). Show it with
  `<script type="module" src="https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js"></script>`
  and `<model-viewer src="../assets/droid.glb" camera-controls auto-rotate ...>`. Give it a fixed-height stage that
  suits your design and a transparent background (`background-color: transparent`). Slow auto-rotate is fine; it is
  the one moving thing on the page.
- a still render exists at `../assets/droid_render.png` (black background; use only as a fallback/poster if you want).

## Real content
**Name:** Obadiah Bernstein. Based on his work: creative technologist, robotics and immersive media. Graduate of Chatham
University (Immersive Media). Works at W.J. Beitler as a .NET MAUI developer and IT analyst (2025 to present).
**Intro copy you may use or trim (his own words):** "I create digital technology projects that immerse users in fun and
creative technical spaces." / "I love multimedia art, from sewing to 3D modeling."
**Email:** Bernsteinobadiah@gmail.com. **Resume:** `../../public/Obadiah_Resume.pdf`.
**Headshots (800x1200 portrait, outdoors, plaid shirt, green trees):** `../../public/headshots/R5__2023.jpg`,
`R5__2028.jpg`, `R5__2037.jpg`, `R5__2100.jpg`. At most ONE still photo on the home page, if any.

**Home page featured work, in this order:**
1. **The droid** (new, work in progress; it has NO name yet: call it "a little bipedal droid" or "Bipedal droid", never "RaptorBot" or "raptor"). A small 3D-printed bipedal droid of his own design: balancing tail, tendon-driven
   fingers, sensor head with a Raspberry Pi 5, 18 bus servos. Green, white and black. Links to an article
   "about the design progress so far" (href `#`, label like "Read the build log"). This is the lead item with the 3D model.
2. **Haptic Alarm System** (capstone). Senior thesis, Chatham University: a haptic alarm system to replace audio alerts in
   medical environments where alarm fatigue is a real problem. Image `../../public/projects/capstone/FobsInChargingStation.jpg`.
3. **.NET MAUI Developer & IT Analyst, W.J. Beitler** (2025 to present). A trucking company; he has built two apps that are
   in production. Image `../../public/projects/wj-beitler/thumb.jpg`.
Then a link to all projects and a contact line.

**Pinned on the Projects page:** the album **"Art is an Offer"**: EDM mixed with acoustic instruments and vocals, about
9 months of work, made with friends. Cover `../../public/Albumcovernotcrooked1.png`. Links to the album page (`#`).

**Projects (slug | category | title | summary | cover under ../../public):**
Categories and their order on the page: Professional Experience, Robotics / Product Production, Film / VFX, One Day Projects.
- professional | W.J. Beitler | App developer and IT analyst at a trucking company. | /projects/wj-beitler/thumb.jpg
- professional | Teaching Assistant, Clayze Program | Full-time TA for a joint CMU and Chatham immersive media program, 2022 to 2024. | /projects/clayze-ta/thumb.jpg
- professional | Projection Mapping, Disuko Rave | Live projection visuals for a Disuko Music rave, built in TouchDesigner. | /projects/projection-mapping-rave/thumb.jpg
- professional | Projection Mapping, Library Show | Large-scale projection show on the front of the university library. | /projects/projection-mapping-show/CoverImage.png
- professional | The Olkes Collection | Photoscanned and retextured a collection of African artifacts for archival and research. | /projects/olkes-collection/preview.png
- robotics | Haptic Alarm System (Capstone) | see above | /projects/capstone/FobsInChargingStation.jpg
- robotics | Clocky, Alarm Clock R&D | Mechanical engineering internship developing a next-generation consumer alarm clock. | /projects/clocky-internship/coverimage.png
- robotics | Knights of Isiah | A custom Raspberry Pi multitool with RFID scanning, a virtual pet, infrared cloning and a frequency reader. | /projects/knights-of-isiah/cover.png
- robotics | Plunter | A robot that reads houseplant soil moisture and speaks it aloud in an AI voice trained on a professor's voice. | /projects/plunter/cover.png
- film-vfx | Aces Wired | A short film about four gambling addicts who must expose a rigged poker system to survive. | /projects/aces-wired/cover.jpg
- film-vfx | Are You Engaged? | A multi-screen installation across three stacked CRT televisions. | /projects/are-you-engaged/cover.jpg
- film-vfx | Handmade Animations | Frame-by-frame hand animation. No digital assist. | /projects/handmade-animations/cover.jpg
- one-day | Harmonic Hues | A real-time audio-reactive painterly visualizer built in TouchDesigner. | /projects/harmonic-hues/cover.jpg
- one-day | CRT Game | A plant growth simulation running on three CRT televisions. | /projects/crt-game/cover.jpg
- one-day | Pinball Game | Pinball with force-sensing flippers. Unity and Arduino. | /projects/pinball-game/cover.jpg
- one-day | Poems | Blender renders paired with original poetry and music. | /projects/poems/cover.jpg
- one-day | Trust Fall | A live-cut music video performed in real time using TouchDesigner and Unity. | /projects/trust-fall/cover.jpg

## When done
Reply with: the files you wrote, the fonts and exact colours used, and anything you were unsure about. Keep it short.
