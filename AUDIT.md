# Portfolio Audit — prakul.tech (`Prakul Chandra`)

**Date:** 29 December 2026  
**Scope:** Full read-only audit of live codebase (`index.html`, `css/*.css`, `js/*.js`, `images/`), rendered screenshots at `1440×900` and `390×844` in dark & light themes, WCAG contrast calculations, and Lighthouse-style technical review.  
**Live state note:** This audit reflects the **current working tree** (including earlier edits: morphing button-teardrop water-ripple theme switch, inline theme-matched `#about` with Tech Stack, `Fieldnotes` in Slot 1, `lightbox` + `reader` modals, `05 / Contact`, slim `49.6px` footer, and mobile nav fixes). No code was modified during Phase 1/2.

> **Blunt verdict:** The raw visual craft is already top 5% for a junior/indie frontend portfolio—the ASCII donut intro, liquid WebGL shader, ASCII dissolve, morphing droplet toggle, and inline About 3D wireframe show real taste and ambition. **However, right now it reads more like a creative-coding toybox than a portfolio that gets you hired.** It takes too long to load, has **48.6 MB** of images, buries your proof of work behind 4 unbuilt concept projects, has **no real email/resume/case studies**, fails **WCAG contrast** on key UI text, and suffers distracting header bleed & hero overlaps.

---

## 1. Design Audit

### What is strong (keep this!)
- **Signature hero interaction:** The 3D-to-ASCII dissolve on click with the liquid nebula pinch (`js/hero.js`) is genuinely memorable.
- **Intro loader:** The spinning ASCII torus, decode text, and split-screen reveal (`js/loader.js`) sets an immediate craft bar—once sped up.
- **Theme transition:** The toggle button morphing into a falling liquid teardrop driving a full-page radial `feDisplacementMap` ripple (`js/theme.js`) is Awwwards-level playful detail.
- **Matched `01 / About` grid:** Exact pixel-symmetric 2×2 grid (`photo` | `3D wireframe` over `bio` | `Tech Stack` pills) with zero wasted horizontal space on desktop.
- **Slim footer:** Down to `49.6px` on desktop with clean gutters and orange accent period (`Prakul.`).
- **Consistent core palette:** Obsidian-violet `#05030d`, lavender-white `#f2f0ff`, muted lavender `#a99fd0`, signature red-orange `#fd400c` / `#e5380a`, and cool lavender light mode `#eef0f8` / `#14112b`.

### What looks amateur, cluttered, or inconsistent
1. **Header bleed & floating-gap peek (Desktop & Mobile, Both Themes):**
   - `header` floats `14–16px` below `top: 0` with no top scrim on desktop. Scrolling past photos or 3D shapes makes sliced fragments of `FRAME · 04`, `FRAME · 06`, or the pink icosahedron peek through the thin strip *above* the navbar and smear through the glass pills.
2. **Hero overlaps (`#work`):**
   - **Desktop (`1440×900`):** The lower-left pink icosahedron overlaps `"Click a shape."` in the bottom-left corner (worst in light mode).
   - **Mobile (`390×844`):** The blue TorusKnot clips off the left edge, and the pink icosahedron collides with both the `Fieldnotes` card and the bottom hint text.
3. **Typography mismatch & OS drift:**
   - `header .brand` and `header nav.links` specify `"Helvetica Neue", Helvetica, Arial, sans-serif`, while body uses **Arimo** from Google Fonts, and metadata/labels jump between Arimo, system monospace, and Arial fallback on Windows. On Windows you are shipping **Arial** in your primary navbar while Mac viewers see **Helvetica Neue**.
4. **No surface separation behind `#blog` text:**
   - In dark mode `#blog`, dates and subtitles sit directly over bright moving purple WebGL plumes with zero scrim/backdrop. Legibility drops whenever a bright shader band drifts behind text.
5. **Palette drift:**
   - `.status-pill i` in `css/extras.css` introduced `#3be898` neon green—an orphan colour not present anywhere else in the violet/magenta/cyan/red-orange/lavender system.
6. **Generic placeholder-looking visuals in `PROJECTS`:**
   - Stock primitive geometries (`TorusKnot`, `Icosahedron`, `Torus`, `Octahedron`, `Dodecahedron`) look like a Three.js tutorial until you replace them with real screenshots, custom GLTF models, or project-specific procedural forms.
7. **Section vertical rhythm & `#about` fold height:**
   - At `1440×900`, `#about` is `1034.89px` tall, pushing the bio headline and Tech Stack below the viewport fold when jumping to `#about`.
   - Between `#photography` (`← Prev / Next →`) and `#contact`, there is excessive dead vertical space (visible in `final_step_115.png`).
8. **Tiny detail polish:**
   - `.site-foot` renders `Prakul` and `.` as separate inline elements visually tight, while `01 / About` / `02 / Album` labels lack uppercase monospace consistency with `SECTION 01 / 05` and `TECH STACK`.
   - `#album` and `#photography` still lack any framing context (are they personal photography? design work? travel? film?). Generic labels `Album · 01` and `Frame · 01` feel unfinished.

---

## 2. Concept & Storytelling — Unifying ASCII, Neon, 3D & Local AI

Right now, you have four cool ingredients fighting for attention: **retro ASCII terminal**, **neon liquid shader**, **clean Helvetica/glass UI**, and **nature photography / local AI (`Fieldnotes`)**. Here are 3 ways to fuse them into **one coherent story**:

### Direction A — "Optical Field Instrument" *(RECOMMENDED)*
**Idea:** Frame the entire site as a **tactile creative-engineering lab & optical instrument**—where digital signals (ASCII grids, shaders, radar telemetry, optical water-ripple transitions) inspect real-world subjects (nature photos via *Fieldnotes*, film/travel photography, interactive 3D rigs).
- **How everything connects:**
  - ASCII = raw digital sensor / sampling layer (the loader donut + hero dissolve)
  - Violet/cyan/magenta neon = optical spectrum / refraction behind frosted glass
  - Red-orange `#fd400c` = active laser / lock / recording indicator (already used in the scroll-spy dot, `LOCK` tag, and ASCII ramp!)
  - Photography & *Fieldnotes* = the *real world* being observed through your software
- **Pros:** Ties **every single existing element** (ASCII, telemetry, 3D, *Fieldnotes*, photography, glass nav) into one unforgettable identity. Mature, distinct, memorable to studios and engineering managers. No colour palette change needed.
- **Cons:** Needs disciplined copywriting and replacing generic geometric placeholders with project-specific visuals/titles over time.

### Direction B — "Brutalist Terminal / Hacker Zine"
**Idea:** Lean all-in on ASCII, monospace, dashed borders, raw telemetry, and CRT scanlines; dial back frosted glass and photography polish.
- **Pros:** Ultra-cohesive with the loader donut and ASCII dissolve; easy to maintain.
- **Cons:** Loses the premium glass/liquid sophistication; risks looking cliché or alienating non-technical hiring managers/clients; photography feels tacked on.

### Direction C — "Minimal Gallery / Studio Monograph"
**Idea:** Dial back neon/ASCII to subtle hover accents; put massive typography, full-bleed photography, and editorial case studies front and center.
- **Pros:** Highest immediate trust for traditional product-engineering & agency hiring; ultra-fast load times.
- **Cons:** Strips away the exact experimental WebGL personality that differentiates you from 10,000 generic portfolios.

**Recommendation:** **Direction A ("Optical Field Instrument")** — keep your signature glass/neon/ASCII/droplet magic, tighten the typography & contrast, elevate *real* work over invented concepts, and make photography/AI feel like part of the same narrative instead of separate sections bolted onto the bottom.

---

## 3. Content & Hiring-Readiness Audit

Ask a hiring manager reviewing `prakul.tech` for 20 seconds: *"Can I hire Prakul next week?"* Right now the honest answer is **no**—here is why:

1. **Hero has NO positioning statement:**
   - The landing viewport shows only `PRAKUL CHANDRA` in the tiny nav pill, `Fieldnotes`, `"Click a shape."`, and `"Scroll or drag..."`. A recruiter landing on `prakul.tech` has no idea you are a **frontend / 3D / WebGL developer open for roles or freelance** without scrolling past 5 shapes or guessing what `Work` means.
2. **No real email, no resume/CV, no LinkedIn/X:**
   - `05 / Contact` currently only links to `https://github.com/prakulchandragit` and a `Copy Link` button that copies that same GitHub URL. A client or recruiter who wants to message you directly **literally cannot contact you**.
3. **4 of 5 hero projects are unbuilt concepts (integrity risk!):**
   - `Darkroom Local`, `Shaderpad Local`, `Whisperlog`, and `Meshcraft` were drafted earlier as *suggested concepts* with empty URLs—they are **not real shipped projects**! A technical interviewer clicking through your wheel and discovering 4/5 slots have no repo, demo, or screenshots will lose trust fast.
   - **Fix:** Either clearly mark real `TODO` / `Lab Experiment` slots with honest status tags, reduce the hero wheel to **real shipped work + this portfolio + 1–2 playable mini-demos**, or build at least 2 of them as genuine live demos.
4. **No case-study depth on `Fieldnotes` (your real star project):**
   - Missing: *Role*, *Problem*, *Key technical decisions* (why `gemma4:e4b`? how schema validation blocks hallucinations?), *Screenshot/GIF*, *Real-world test results / latency*, *Stack chips*, and *Live/Demo instructions*.
5. **Typos in `#about` ([index.html](file:///C:/Users/Jagdish%20Chandra/Desktop/portfolio/index.html#L139-L144)):**
   - `"WebGL intergrations"` → **`"WebGL integrations"`**
   - `"This website might be the prime example of my capabilities maybee."` → Self-deprecating + typo weakens hiring confidence! Replace with a sharp 1-sentence statement about what you build and what you're looking for (or keep your voice cleanly without `"maybee."`).
6. **Blog post provenance check:**
   - The 2 posts *"Running Gemma 4 Vision Offline With Uncertainty Guardrails"* and *"A Morphing Water-Droplet Theme Switch With View Transitions"* were generated from your repo/code in this session—**review and personalize them in your own voice** (especially before linking to recruiters).
7. **Zero captions/context in `Album` & `Photography`:**
   - `Album · 01..09` and `Frame · 01..31` tell the viewer nothing (location, camera/lens, mood, or why there are two separate photo carousels!). Decide whether **Album** is personal/graphic work vs **Photography** (or merge/rename them clearly).

---

## 4. UX & Interaction Audit

1. **Surprise auto-redirect on hero shape zoom (`js/hero.js:560–578`):**
   - Clicking a shape turns it ASCII, zooms to fill the screen, and **silently navigates away** via `location.href = u` once `fade > 0.85`—with **no progress bar, no countdown, and no clear "Opening GitHub..." cue**. During our live audit, clicking the zoomed canvas at `{x: 200, y: 400}` immediately bounced the tab to GitHub.
   - **Fix:** Show a crisp overlay label (`Opening Fieldnotes on GitHub… — click or press Esc to cancel`) and open external repos in a safe way OR pause on an in-page case-study card before leaving `prakul.tech`!
2. **Hero wheel discoverability & mobile feel:**
   - Users must realize they can scroll/drag *through* 5 shapes before the page actually scrolls downward. On mobile, touch-scrolling from the top gets temporarily caught in the wheel, and the clipped blue TorusKnot + colliding pink icosahedron crowd the `Fieldnotes` card.
3. **Scroll-spy lag (`js/extras.js`):**
   - At `1440×900`, scrolling straight to the top of `#about` occasionally left the navbar dot stuck on `ALBUM` (due to `rootMargin: "-15% 0px -35% 0px"` + `intersectionRatio` picking whichever section has a higher ratio fraction when a taller section meets a shorter one).
4. **Modals lack focus management & mobile swipe:**
   - `#lightbox` and `#reader` have `aria-hidden` toggles and `Escape` close, **but do not trap keyboard focus**, do not restore focus to the trigger element on close, and `#lightbox` has **no touch-swipe left/right** on phones.
   - `#lightbox` also keeps an empty `<img src="">` in the DOM when closed (minor validator/Lighthouse note).
5. **Hero wheel `smooth.js` + `css/base.css` conflict:**
   - `css/base.css` sets `html { scroll-behavior: smooth; }`, while `js/smooth.js` implements custom inertial `wheel` scrolling + anchor tweening. Native smooth scroll can fight custom `scrollTo` or hash jumps if `behavior: "instant"` is ever omitted.
6. **Photography carousel framing on mobile:**
   - At `390×844`, the looping `#photography` track begins with a narrow/clipped sliver of `Frame · 01` on the left edge, making the caption look sliced (`ME · 01`).
7. **Loader lock duration:**
   - `INTRO_EVERY_VISIT = true` replays the **~5.3s minimum intro** (`2800ms` min + `2500ms` exit/split) on **every reload**—and during our audit it sat at **`098%` past 10 seconds** waiting on `window.load` (which waited on 48.6 MB of images!).

---

## 5. Polish Ideas Ranked by Impact vs Effort

| Rank | Idea | Impact | Effort |
|------|------|--------|--------|
| 1 | Compress oversized older images (`album/6..9`, `photography/2..13`) — cuts ~35–40 MB! | 🔥 Critical | Low |
| 2 | Fix top header scrim so scrolled content stops bleeding above/behind navbar pills | High | Low |
| 3 | Fix hero `#work` overlaps (desktop hint vs pink icosahedron; mobile card + shape framing) | High | Low–Med |
| 4 | Fix failing WCAG contrast on `.btn-solid` (`#fd400c`/`#e5380a` buttons), `.tag`, `.tele`, and `#blog` backdrop | High | Low |
| 5 | Flip `INTRO_EVERY_VISIT = false` + decouple loader from slow gallery images (`DOMContentLoaded` + fonts, not 48 MB `load`) | High | Low |
| 6 | Add hero positioning tagline (e.g. `Frontend · WebGL · Local AI`) + clear role/CTA | High | Low |
| 7 | Replace silent hero auto-redirect with an explicit cancelable preview / in-page case study drawer | High | Med |
| 8 | Add `og:image`, `twitter:card`, `canonical`, `sitemap.xml`, `robots.txt`, JSON-LD `Person`, Netlify `_headers`, `404.html` | Med–High | Low |
| 9 | Touch-swipe in `#lightbox` + focus trap/return in `#lightbox` & `#reader` | Med | Low–Med |
| 10 | Unify navbar font (`Arimo` / loaded geometric sans instead of Windows `Arial` fallback) | Med | Low |
| 11 | Pause `hero.js` WebGL loops when `#work` is offscreen + drop `preserveDrawingBuffer: true` if unneeded | Med–High (mobile GPU) | Low–Med |
| 12 | Subtle scroll-reveal fade/rise (`IntersectionObserver`) on sections & cards (respecting reduced-motion) | Med | Low |
| 13 | Custom subtle cursor ring on desktop pointer hover over interactive 3D shapes & gallery cards | Low–Med | Med |
| 14 | Real project-specific GLTF/procedural visuals in `hero.js` replacing tutorial primitives | High | High |

---

## 6. Technical & Lighthouse-Style Audit

### Performance *(Estimated risk: Poor–Moderate until images + loader are fixed)*
- **Image payload crisis — `48.62 MB` total (`code` is only `139.4 KB`!):**
  - `images/album/6.webp`: **8.17 MB** (`3300×5100`)
  - `images/album/7.webp`: **4.86 MB** (`3300×5100`)
  - `images/album/9.webp`: **4.14 MB** (`3300×5100`)
  - `images/photography/13.webp`: **3.39 MB** (`5373×3582`)
  - `images/album/8.webp`: **3.29 MB** (`3300×5100`)
  - `images/photography/8.webp`, `9.webp`, `6.webp`: **2.0–2.3 MB** each (`5624–6000px` wide)
  - Compare with the 19 newly added WebPs (`14..32.webp`), which average **~295 KB** (`5.62 MB` total!). Re-encoding the older 21 images to max edge `2200–2400px` q82–84 will likely cut **`>35 MB`** immediately.
- **LCP / Intro Loader blocker:**
  - `loader.js` stays up for `>= 5.3s` (`MIN = 2800ms` + `2500ms` exit) AND blocks on `window.load`. In our live test it hung at `098%` **past 10 seconds**! Even with `loading="lazy"`, eager/in-viewport cards trigger fetches that stall `load` and destroy Lighthouse LCP/Speed Index.
- **3 live WebGL contexts on one page (mobile GPU cost):**
  - `js/hero.js` creates **two** `WebGLRenderer`s (`#bg` shader + `#gl` 3D shapes with `preserveDrawingBuffer: true`!).
  - `js/about.js` creates a **third** `WebGLRenderer` (`#evac`).
  - `hero.js` **never pauses** when scrolled offscreen (`#work` out of view).
  - `drawAscii()` loops through every cell calling `actx.fillText(c, ...)` individually every frame on CPU when ASCII is active—works on desktop, can stutter on mid-range Androids.
  - `js/sections.js` runs its `requestAnimationFrame(run)` loop forever even when `prefers-reduced-motion: reduce` is enabled (it just early-returns inside `forEach`).
- **No `defer`/SRI on Three.js r128 CDN** (`cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js`, released 2021). Works, but pinning SRI integrity (and evaluating a future upgrade or local fallback) improves reliability & security.
- **No Netlify `_headers` file:** Static assets miss long-term `Cache-Control: public, max-age=31536000, immutable` on `*.webp`.

### Accessibility *(Exact WCAG contrast calculations)*

| Pair | Colours | Ratio | WCAG Result |
|------|---------|-------|-------------|
| Dark `--fg` on `--bg` | `#f2f0ff` on `#05030d` | `18.22:1` | PASS (AAA) |
| Dark `--dim` on `--bg` | `#a99fd0` on `#05030d` | `8.35:1` | PASS (AAA) |
| Dark `--ascii` on `--bg` | `#fd400c` on `#05030d` | `5.77:1` | PASS (AA) |
| **Dark white text on `.btn-solid` (`GITHUB →`, 11px)** | `#ffffff` on `#fd400c` | **`3.55:1`** | **FAIL (AA normal)** |
| **Light white text on `.btn-solid` (`GITHUB →`, 11px)** | `#ffffff` on `#e5380a` | **`4.28:1`** | **FAIL (AA normal)** |
| **Light `--ascii` on `--bg` (`.post-tag`, `.rm-tag`, 10–11px)** | `#e5380a` on `#eef0f8` | **`3.77:1`** | **FAIL (AA normal)** |
| **Dark `.tag` (`P1..P6` approx opacity 0.48)** | `#514c69` on `#05030d` | **`2.52:1`** | **FAIL** |
| **Light `.tag` (`P1..P6` approx opacity 0.58)** | `#9490b3` on `#eef0f8` | **`2.67:1`** | **FAIL** |
| **Dark `.tele` (10px approx opacity 0.55)** | `#5d5776` on `#05030d` | **`3.01:1`** | **FAIL (normal text)** |
| **Light `.tele` (10px approx opacity 0.72)** | `#807ca1` on `#eef0f8` | **`3.47:1`** | **FAIL (normal text)** |
| Light `--fg` on `--bg` | `#14112b` on `#eef0f8` | `16.12:1` | PASS (AAA) |
| Light `--dim` on `--bg` | `#575184` on `#eef0f8` | `6.33:1` | PASS (AA) |

Other accessibility gaps:
- `#lightbox` and `#reader` do **not** trap keyboard focus or return focus to the opener button on close.
- `#lightbox` is missing `aria-modal="true"` (present on `#reader`, missing on `#lightbox`).
- `js/loader.js` & `js/theme.js`: `prefers-reduced-motion` is respected properly across scripts (good!), though `sections.js` should skip scheduling `rAF` entirely under reduced-motion.
- Hero `#stage` uses `role="application"`, which overrides normal screen-reader browsing shortcuts inside it—verify keyboard navigation announcements carefully (arrow keys + Enter/Space work!).
- Double-check `Next →` button accessible name in `#photography` (`aria-label="Next"` exists in HTML, yet browser AX tree exposed `"Next →"`—inspect carefully in Phase 3).
- Add a **"Skip to content"** link (`#about`) for keyboard users.

### SEO & Deployment (`prakul.tech` on Netlify)
- **Missing:** `<link rel="canonical" href="https://prakul.tech/">`
- **Missing:** `og:url`, `og:type`, `og:image` (1200×630 preview card), `twitter:card`, `twitter:image`
- **Missing:** JSON-LD structured data (`@type: "Person"` with `name`, `url`, `sameAs` GitHub)
- **Missing:** `robots.txt`, `sitemap.xml`, custom `404.html`, Netlify `_headers` (caching + security headers)
- **Missing:** Explicit `width` / `height` on `<img>` tags in `js/sections.js` and `me.jpeg` (prevents CLS shifts during lazy decode!).

### Bugs & Dead Code Found
1. **Loader hang past 10s (`098%`)** waiting on `window.load` + `48.6 MB` images.
2. **Dead `about-open` checks** in `js/hero.js:189` and `js/smooth.js:69, 101`.
3. **Dead CSS** in `css/base.css` (`.panel [contenteditable]`) and `css/sections.css` (`.about`, `.end`, old `.site-foot`, `.foot-row`, `.foot-line`).
4. **Unused `package-lock.json`** (88 bytes) with no `package.json`.
5. **Typos** in `#about`: `"intergrations"` and `"maybee."`.
6. **Scroll-spy lag** at the top of `#about` (active dot stuck on `ALBUM`).
7. **Unwanted immediate redirect** on clicking a zoomed hero shape without a clear cancel/progress overlay.
8. **Mobile `#photography` left-edge sliver** clipping `Frame · 01` caption (`ME · 01`).
9. **Conflict risk:** `html { scroll-behavior: smooth; }` alongside custom `js/smooth.js`.
10. **Console errors / failed requests on localhost:** **0** (clean baseline!).
11. **Uncommitted local changes:** `css/about.css` and `index.html` (Tech Stack addition) are currently modified locally and not pushed to `origin/main`.

---

## 7. Prioritised Implementation Plan

### Quick Wins (< 1 hour total)
1. **Image compression pass:** Re-encode the 21 oversized older images (`album/1..9.webp`, `photography/2..13.webp`) to max edge `2400px` WebP (expect **~48.6 MB → ~10–12 MB** with zero visible loss).
2. **Fix loader timing & first-visit policy:** Set `INTRO_EVERY_VISIT = false`, cap `MIN` slightly tighter (~1800ms), and don't let slow lazy gallery images stall `098%`.
3. **Fix all WCAG contrast failures:** Darken accent button fill / text contrast cleanly (staying inside the existing red-orange family, or dark `#05030d` text on `#fd400c` → **`5.77:1` PASS!**), brighten `.tag` and `.tele` opacity above `4.5:1`, replace orphan `#3be898` status dot with existing palette accent (`cyan` or `--ascii`).
4. **Fix header bleed & top scrim (desktop + mobile)** and remove dead `about-open` / `.about` / `.end` / `[contenteditable]` / `package-lock.json` leftovers.
5. **Fix hero bottom-left overlap** (`"Click a shape."` vs pink icosahedron on desktop; TorusKnot + card + hint on mobile).
6. **Fix `#blog` readability** with a subtle translucent card/panel backdrop over moving shader plumes, and tighten `#about` top padding/spacing so bio + Tech Stack sit comfortably inside `1440×900`.
7. **Fix typos** (`integrations`, remove/tighten `"maybee."` once approved) and fix `js/extras.js` scroll-spy threshold/rootMargin so `ABOUT` highlights accurately.
8. **Fix `#photography` mobile left-edge initial scroll offset** so `Frame · 01` never slices off-screen.
9. **Add SEO + Netlify essentials:** `canonical`, `og:url`, `og:image` (once chosen/created), `twitter:card`, JSON-LD `Person`, `robots.txt`, `sitemap.xml`, `404.html`, `_headers`, SRI integrity on Three.js CDN.

### Medium (1 day)
10. **Add hero positioning tagline & role CTA** right inside `#work` (e.g., `"Frontend · WebGL · Creative Dev"` + quick jump to `Fieldnotes` / `Contact` — without crowding the 3D wheel).
11. **Replace silent hero auto-redirect** with a cancelable **"Opening repo…"** indicator or an in-page **Fieldnotes case-study modal** (role, problem, guardrails architecture, screenshots, GitHub link).
12. **Upgrade `#lightbox` & `#reader` accessibility + touch:** focus trap, return focus on close, `aria-modal="true"` on `#lightbox`, remove empty `src=""` warning risk, add mobile touch-swipe (`pointerdown/up` deltaX) in `#lightbox`.
13. **Pause `hero.js` WebGL loops offscreen** via `IntersectionObserver`, stop `sections.js` `rAF` under `prefers-reduced-motion`, test removing `preserveDrawingBuffer: true` safely.
14. **Unify typography** (`Arimo` across header, loader, and body so Windows stops falling back to Arial; consider `Space Mono` or keeping crisp system monospace deliberately).
15. **Add tasteful scroll-reveal transitions** (`opacity` + `translateY`) across sections and cards (respecting `prefers-reduced-motion`).
16. **Add real `Contact` options** (email/LinkedIn/X/resume link once supplied in TODOs below) — optionally a zero-backend Netlify Forms contact drawer if desired.

### Big Bets (multi-day / portfolio-defining)
17. **Replace primitive placeholder shapes with real project visuals** (custom Blender `.glb` models, interactive ASCII/GLSL shaders per project, or glass-framed live previews inside the wheel).
18. **Replace the 4 unbuilt concept cards** with real shipped mini-experiments or case studies (e.g. interactive *ASCII Donut Lab*, *Water-Droplet Ripple Sandbox*, *Fieldnotes Case Study*, *This Portfolio*).
19. **Merge `#bg` + `#gl` into a single WebGLRenderer** (cuts GPU context count from 3 → 2 on mobile and removes duplicate DPR resize overhead).
20. **Real curated photography gallery** with EXIF metadata (camera, lens, shutter, ISO, location) and optional filter tabs (*Landscapes*, *Streets*, *Album*).

---

## 8. Owner TODOs (only you can fill these in!)

Please confirm or provide these before I put placeholder facts on `prakul.tech`:

- [ ] **Real contact email** (do you want a `mailto:` email, a Netlify contact form, or both?)
- [ ] **Social / profile links:** LinkedIn, X/Twitter, Instagram, CodePen, DEV.to?
- [ ] **Resume / CV PDF** (if you want a Download Resume button in About or Contact)
- [ ] **Hero positioning line & availability:** e.g. *"Looking for frontend / creative-dev internships, full-time roles, or freelance projects"* + location/timezone (optional)
- [ ] **Real projects policy:** Keep `Darkroom Local`, `Shaderpad Local`, `Whisperlog`, `Meshcraft` explicitly labeled as *Concepts / In Progress*, replace them with real repos/experiments, or shrink the wheel to only shipped projects?
- [ ] **Fieldnotes case-study facts:** Real-world test results, hardware/latency numbers, screenshots/GIF, role, any live demo URL?
- [ ] **About bio wording:** Confirm fixing `"intergrations"` → `"integrations"`, and whether you want to keep `"maybee."` or replace the line with something sharper for recruiters.
- [ ] **Album vs Photography:** What is the difference between the two sections, and do you have real captions/locations/years (or camera/lens info)?
- [ ] **Social share image (`og:image`, `1200×630`):** Want me to generate/capture a crisp dark-mode hero screenshot for `prakul.tech` link previews?
- [ ] **Tech Stack confirmation:** Add or remove any languages/tools (e.g., Tailwind, TypeScript, Next.js, Blender, Figma, Python, Lightroom)?
- [ ] **Blog posts:** Confirm whether to keep the 2 drafted articles (*Fieldnotes guardrails*, *Water-droplet toggle*) as-is, rewrite them, or revert to TODO drafts until you write your own.

---

**STOPPING HERE FOR PHASE 2 APPROVAL.**  
Tell me which items from the plan (**Quick Wins**, **Medium**, and/or **Big Bets**) you approve—and any answers to the TODOs above—before I start editing code in Phase 3.
