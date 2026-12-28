# Rakibul Hasan — Portfolio

Personal portfolio of **Rakibul Hasan**, backend & automation developer and CSE student at DIU, Dhaka.

The design is called **The run**: the page is one wall with a marble machine on it. Press the big red button and one
ball, a client's request, rolls down the whole page through the four kinds of work, and lands in a tray that holds
one ball for every project built so far.

- **Each kind of work has one colour**: gold for backend, pink for automation, green for e-commerce, sky for IoT, and
  the project cards use the same ones. Red is only for the ball and for the buttons that start something.
- **The machine** (`src/run/`) is a set of 3D pictures rendered in Blender, laid out as normal page content. There is no
  WebGL. `engine.ts` measures the scenes, joins them with rails and tubes into one path, and moves the ball with the
  scroll position; drawers, gears, the bell, the shutter and the robot are short picture strips drawn on a canvas.
  It only runs while something moves or a scene with moving parts is on screen.
- **The button** plays the run for the visitor at a reading pace (`tour.ts`): the page glides to each part and rests there
  as long as its words take to read, while the ball rolls on, slowly on the rails and faster where it falls. Pause and
  Next are at the bottom of the screen, and any touch, key or wheel hands the page back at once.
- **The contribution year** (`src/Year.tsx`) drops one ball for every 10 contributions into its week.

With reduced motion the machine stands still, and without JavaScript the page is complete.

Type is **Anek Latin**, one variable family used wide for headings and normal for reading (`src/assets/fonts`, subset).
Colours are tokens at the top of `src/styles.css`.

**Live:** [rakibulx33.me](https://rakibulx33.me) · **GitHub:** [@rakibulx33](https://github.com/rakibulx33)

Earlier designs are kept on branches: `ultraviolet-theme` (the terminal), `ember-theme` (the orange terminal), `lines-theme` (the metro map), `exhibition-theme` (the gallery show) and
`signal-theme` (the circuit board).

## Search

`/`, `Ctrl K` or `⌘K` opens search (`src/Palette.tsx`): every section, project and profile, and a few typed commands
such as `hire` and `resume`.

## GitHub contributions (live)

`scripts/fetch-github.mjs` asks GitHub's GraphQL API for the last year of contributions and writes
`src/github.json`, which is baked into the page. The deploy workflow runs it before every build **and every hour**
(`schedule` in `.github/workflows/static.yml`), so the graph stays current without calling a third-party API from
the visitor's browser. Private contributions are counted because the GitHub profile shows them.
Locally, `npm run github` refreshes the file (set `GITHUB_TOKEN` for the GraphQL source; without it, a public
mirror is used). GitHub pauses scheduled workflows in repositories with no activity for 60 days; any push resumes them.

The section draws the year as falling balls: one column per week, one ball for up to 10 contributions. Pointing at or
tapping a week shows its number. Without JavaScript or with reduced motion, it is simply shown.

## Resume builder (`resume`)

`resume` (or `cv`, or the "get my resume" buttons) opens a builder that lays out a **resume** (one page), a **CV**
(full record) or a **project portfolio** (cover page plus a card per project) from the same data as the site, and
exports it to PDF with the browser's print dialog, so the PDF has real, selectable text. Options: three looks
(Clean, Split for the resume, Terminal), accent colour, a focus (backend, full-stack, automation and AI, IoT) that
puts the most relevant projects and skills first, editable headline and summary, section toggles, project count,
optional photo and phone number. The page count shown is an estimate and matched Chromium's output in testing.

- Content comes from `src/data.ts` (`PROFILE`, projects, companies, research, skills), so updating the site updates the documents.
- The phone number is typed into the builder and saved only in the visitor's own browser. Do not put it in the repo.
- Code: `src/Resume.tsx` (UI and document), `src/resumeModel.ts` (options and content rules), `src/resume.css`
  (builder, templates and print rules). It is loaded on demand, so it does not affect the first page load.

## CV page (`/cv/`)

`public/cv/index.html` is the full CV at a fixed address, so it can be linked, found in search and sent as a PDF.
`public/cv/short/index.html` is the one-page version; it points search engines to the full CV and stays out of the sitemap.
Each PDF is made from its page: after an edit, run `python3 scripts/cv-pdf.py` and commit both.

## Project briefs (`hire`)

`hire` asks six quick questions and sends the answers as a brief, two ways at once:

- **Email** through [FormSubmit](https://formsubmit.co) (no backend). The first submission sends an activation link to the inbox.
- **Telegram** through a small Cloudflare Worker in [`worker/`](worker/README.md), which keeps the bot token secret.
  `HIRE_RELAY` in `src/data.ts` points the site at it (set it to `""` for email only).

The visitor sees "Delivered" as soon as either one lands. If both fail, they can open their email app or copy the brief.

## SEO

- **Prerendered HTML.** `npm run build` server-renders the page (`src/entry-server.tsx` →
  `scripts/prerender.mjs`) so crawlers, link previews and AI assistants get the full content
  without JavaScript; the client hydrates it. Animations are progressive enhancement: content is
  only hidden while JS runs.
- ProfilePage + Person + WebSite JSON-LD, Open Graph/Twitter cards (`public/og.jpg`, 1200×630),
  favicon set + web manifest, image sitemap (lastmod stamped at build), `robots.txt`, `llms.txt`.
- IndexNow key in `public/` and a post-deploy ping in the workflow (Bing, Yandex, Seznam, Naver).

## Tech Stack

- **Vite** + **React 19** + **TypeScript** (static SPA, deploys to GitHub Pages)
- Hand-written CSS with design tokens (`src/styles.css`), Tailwind v4 for the reset
- **Anek Latin** (variable font, subset), self-hosted
- The resume builder keeps **Instrument Sans** and **Martian Mono** for its documents, loaded only with the builder
- **lucide-react** for icons
- No animation framework: the effects are CSS plus `src/run/engine.ts`, and every animation respects `prefers-reduced-motion`

## Structure

```
index.html         — Vite entry + SEO/meta + JSON-LD
src/main.tsx       — React entry (hydrates the prerendered HTML)
src/entry-server.tsx — server render used at build time
scripts/prerender.mjs — writes the rendered page into dist/index.html
src/data.ts        — projects, research, skills and links (edit this to change content)
src/github.json    — last year of GitHub contributions (written by scripts/fetch-github.mjs)
src/Portfolio.tsx  — page layout and sections
src/run/engine.ts  — the ball, the rails and the moving parts
src/run/tour.ts    — the pace of the run after the button is pressed
src/run/Machine.tsx, Face.tsx — one scene of the machine, and the robot's face
src/run/scenes.json — sizes and ball paths of the scenes (written by the picture export)
src/assets/run/    — the rendered pictures
src/Year.tsx       — the contribution year as falling balls
src/Palette.tsx    — search (Ctrl K)
src/Resume.tsx     — resume / CV / portfolio builder (lazy-loaded); resumeModel.ts, resume.css
src/Hire.tsx       — the project-brief dialog
src/Extras.tsx     — the matrix easter egg
src/store.ts       — small achievements and page-wide events
src/hooks.ts       — in-view and clock hooks
src/styles.css     — tokens and styles
scripts/fetch-github.mjs — fetches the contribution calendar before each build
public/            — profile.jpg/.webp, og.jpg, icons, robots.txt, sitemap.xml, llms.txt, CNAME
worker/            — Cloudflare Worker that forwards briefs to Telegram (deployed separately)
```

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # → dist/
npm run preview  # preview the production build
```

## Deployment

Pushing to `main` triggers `.github/workflows/static.yml`, which fetches the GitHub contributions, builds the Vite
app and publishes `dist/` to GitHub Pages (served at the `rakibulx33.me` custom domain via `public/CNAME`).
The same workflow runs every hour to refresh the contribution graph; IndexNow is pinged only on pushes.

---

© 2026 Rakibul Hasan · rakibulx33@gmail.com
