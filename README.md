# সহজ পদার্থবিজ্ঞান — HSC (HSC_P)

A free Bangla website that teaches HSC Physics by starting from real life and building up to definitions, equations and derivations.

Built with [MkDocs Material](https://squidfunk.github.io/mkdocs-material/). Every push to `main` rebuilds and publishes the site automatically (see `.github/workflows/deploy.yml`).

## One-time setup (already done once)

1. Repo **Settings → Pages → Source: GitHub Actions**.
2. Site address: `https://tabassummim.github.io/HSC_P/`

## Folder map

```
docs/
  index.md                     home page
  how-to-read.md               how each topic page is structured
  physics-1/
    index.md                   chapter list
    ch04-newtonian-mechanics/
      index.md                 chapter overview + topic map
      02-newtons-second-law.md ← gold-standard example page
      img/                     this chapter's diagrams (SVG/PNG)
  javascripts/sims.js          interactive simulations (add new ones here)
  stylesheets/extra.css        small style tweaks
  vendor/katex/                math rendering (bundled, works offline)
templates/
  topic-template.md            copy this for every new topic
  ai-drafting-prompt.md        prompt to draft a topic with Claude
mkdocs.yml                     site settings + navigation menu
```

## How to add a new topic (the production loop)

1. **Draft** — paste `templates/ai-drafting-prompt.md` into Claude with the topic name and textbook pages.
2. **Check** — compare every definition, equation and derivation with the textbook/syllabus. Fix anything wrong.
3. **Localise** — make sure the stories are familiar Bangladeshi situations.
4. **Visuals** — replace each `<!-- VISUAL: ... -->` with a diagram in that chapter's `img/` folder. Hand-drawn photos are fine. For sliders, add a sim in `docs/javascripts/sims.js` and use `<div class="sim" data-sim="name"></div>`.
5. **Save** the file as `docs/physics-1/chXX-.../NN-topic-name.md`.
6. **Add it to the menu** in `mkdocs.yml` under its chapter, and mark it ✅ in the chapter's `index.md`.
7. **Push** — the site updates in about a minute.

## Animated explainer videos (with Bangla narration)

Each topic can have an animated explainer in `docs/explainers/<topic>/`:

- `scenes.js` — the whole video: each scene has narration `lines` (caption + spoken text) and a `draw()` function. Animations are timed to when each line starts (`B[k]`), so the picture always follows the voice.
- `../player.js` — shared player (play/pause, scrub, chapters, speed, voice switch). Copy `newton-2nd-law/` as the starting point for a new topic.

Build steps after editing `scenes.js`:

```bash
pip install edge-tts playwright numpy && playwright install chromium   # once
python tools/build_narration.py docs/explainers/<topic>   # both voices + timing.json (~4 min)
python tools/render_video.py   docs/explainers/<topic>   # video-female.mp4 / video-male.mp4
```

Voices: Microsoft neural `bn-BD-NabanitaNeural` (female) and `bn-BD-PradeepNeural` (male).
For YouTube/Facebook, upload the MP4s from the topic folder.

## Preview on your own computer (optional)

```bash
pip install -r requirements.txt
mkdocs serve
```
Then open http://127.0.0.1:8000 — the page refreshes as you edit.

## Writing rules

- Order: life → intuition → terms → equations → more life stories → common mistakes → connections.
- Every derivation step has a "কেন?" line.
- Own words and own diagrams only — never copy text or figures from textbooks.
- Clarity over beauty: a rough correct diagram beats a pretty confusing one.
