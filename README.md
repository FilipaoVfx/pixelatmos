# Pixelatmos

**Creative tools + tech-culture wallpapers.** Live at **[pixelatmos.com](https://pixelatmos.com)**.

Pixelatmos is an independent studio site: a small suite of original, browser-based
creative tools (ASCII Lab, Visual Protocol, 3D Lab) plus a curated gallery of
tech-culture wallpapers.

## Tech stack
- **[Astro 5](https://astro.build)** (`output: 'server'`) deployed on **Cloudflare Workers** (`@astrojs/cloudflare`)
- **React 19** islands for the interactive tools
- **Tailwind CSS** (neobrutalism design tokens)
- **Supabase** — Postgres (wallpapers), Storage (images), Auth
- **OpenRouter** — vision LLM for Visual Protocol
- Analytics: Microsoft Clarity (consent-gated)

## Quick start
```bash
npm install
cp .env.example .env      # fill in values
npm run dev               # http://localhost:4321
```
See **[CONTRIBUTING.md](CONTRIBUTING.md)** for full setup, scripts, and workflow.

## Project structure
```
src/            # app source (pages, layouts, components, features, services, lib, utils)
docs/           # documentation
  ├─ architecture/   # editable Excalidraw diagrams (runtime, deploy, tools)
  ├─ product/        # product docs (3D Lab, aesthetic manifesto)
  └─ seo/            # SEO and GEO reports
db/             # database schema
public/         # static assets (robots.txt, favicon, avatar)
```

## Creative tools
| Tool | What it does | Runs |
|------|--------------|------|
| **Auroglyph** (`/auroglyph`) | Name/camera/photo/video → lit ASCII clip (MP4/WebM/PNG) | 100% in-browser |
| **Projector Stage** (`/projector-visuals`) | Live ASCII art fitted to a wall by its corners | 100% in-browser |
| **3D Lab** (`/3d-lab`) | Text/SVG → interactive 3D (sculpt, export PNG/GLB) | 100% in-browser |
| **ASCII Lab** (`/ascii-lab`) | Video → ASCII art (HTML/TXT/JSON) | 100% in-browser |
| **Visual Protocol** (`/visual-protocol`) | Image → structured creative brief | server-assisted (LLM) |

3D Lab is powered by our open-source package **[`@filipaovfx/svg3d`](https://github.com/FilipaoVfx/Svg3Ddesign)**.

## Deployment
Pushing to `main` triggers a Cloudflare build (`npm ci && npm run build`) that
deploys the Worker to pixelatmos.com. See [docs/deploy.md](docs/deploy.md).

## Documentation
- Architecture diagrams → [docs/architecture/](docs/architecture/)
- Product / 3D Lab → [docs/product/3d-lab.md](docs/product/3d-lab.md)
