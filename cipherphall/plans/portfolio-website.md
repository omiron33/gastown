---
title: "Shane Fisher Portfolio Website"
formula: "portfolio-website"
type: gastown-plan
version: 1
priority: 70
convoy:
  name: "Portfolio Website"
  threat_level: "standard"
phases:
  - id: phase-1
  - id: phase-2
    needs: [phase-1]
  - id: phase-3
    needs: [phase-2]
  - id: phase-4
    needs: [phase-3]
  - id: phase-5
    needs: [phase-4]
gates:
  - after: phase-4
    type: build
    command: "npm run build"
---

# Shane Fisher Portfolio Website

> Status: Planned
> Priority: P2 - External showcase

## Goals

- Build a professional portfolio website showcasing 5 major projects
- Create compelling visual presentation with screenshots and demos
- Deploy to public URL with custom domain
- Establish professional web presence for Shane Fisher (omiron33)
- SEO-optimized for discoverability

## Non-Goals

- Blog or content management system
- User accounts or authentication
- Backend database (static site only)
- Project deployment/hosting infrastructure

## Projects to Showcase

### Tier 1 - Hero Projects

1. **Cipherphall** - 3D Diegetic Vibe-Coding RPG
   - Tech: React Three Fiber, Tauri/Rust, PostgreSQL
   - Lines: 103K+
   - Status: Active development
   - Path: `~/Code/gt/cipherphall/`
   - GitHub: omiron33/cipherphall (private)

2. **Sorta Tools** - Professional Sora Video Creation Platform
   - Tech: Next.js 15, Clerk, Supabase, OpenAI Sora API
   - Path: `~/Code/sortatools/`
   - GitHub: omiron33/soravideoextender
   - Deployed: Vercel (production)

3. **TechnoChristianity** - Knowledge Atlas & AI Research Platform
   - Tech: Next.js 15, Supabase, Trigger.dev
   - Path: `~/Code/Technochristian/`
   - Deployed: Vercel (production)

### Tier 2 - Supporting Projects

4. **Vibe Site Builder** - Multi-Agent Project Discovery & Planning
   - Tech: Next.js, Firecrawl MCP, multi-agent orchestration
   - Path: `~/Code/vibe-site-builder/`

5. **RepoSeed** - External Control Plane for AI Planning
   - Tech: AI planning + task farming across repos
   - Path: `~/Code/RepoSeed/`
   - GitHub: omiron33/RepoSeed

## Critical Files

| File | Role |
|------|------|
| `portfolio-site/package.json` | Next.js dependencies |
| `portfolio-site/app/page.tsx` | Homepage with hero + project grid |
| `portfolio-site/app/projects/[slug]/page.tsx` | Project detail pages |
| `portfolio-site/components/ProjectCard.tsx` | Reusable project card component |
| `portfolio-site/public/screenshots/` | Project screenshots and assets |
| `portfolio-site/data/projects.ts` | Project metadata (titles, tech, links) |

## Phase 1: Asset Collection & Research {#phase-1}

**Goal:** Gather all visual assets, project descriptions, tech stacks, and links.

- [ ] Launch Cipherphall locally and capture 5 key screenshots (hub world, combat, terminal, asset pipeline, TUI)
- [ ] Visit sortatools deployed site and capture 5 screenshots (homepage, video creator, gallery, pricing, dashboard)
- [ ] Visit TechnoChristianity deployed site and capture 4 screenshots (atlas, research, AI features)
- [ ] Launch vibe-site-builder locally and capture 3 screenshots
- [ ] Launch RepoSeed locally and capture 3 screenshots (planning UI, task farm, multi-repo view)
- [ ] Extract project descriptions from each README
- [ ] Document tech stacks for each project (frameworks, languages, key libraries)
- [ ] Collect all live URLs, GitHub links, and deployment info
- [ ] Create `portfolio-assets/` directory with subdirectories for each project
- [ ] Record 15-second screen capture GIFs for hero projects (Cipherphall, Sorta Tools)

## Phase 2: Site Architecture & Design {#phase-2}

**Goal:** Design layout, choose framework, define data structure.

- [ ] Create Next.js 15 project with App Router at `~/Code/portfolio-site/`
- [ ] Configure TypeScript, Tailwind CSS, and ESLint
- [ ] Choose and install UI component library (shadcn/ui recommended)
- [ ] Design dark cyberpunk theme matching Cipherphall aesthetic (neon accents, low-poly feel)
- [ ] Create project data schema in `data/projects.ts` with fields: slug, title, description, tech[], liveUrl, githubUrl, screenshots[], tier, featured
- [ ] Design responsive layout: mobile-first, tablet, desktop breakpoints
- [ ] Sketch wireframes for homepage (hero + project grid) and project detail pages
- [ ] Plan navigation: sticky header with GitHub/LinkedIn/email links
- [ ] Design footer with contact form or email link
- [ ] Create reusable component architecture: ProjectCard, TechBadge, Screenshot Gallery, Hero Section

## Phase 3: Build Portfolio Site {#phase-3}

**Goal:** Implement all pages, components, and functionality.

- [ ] Build homepage (`app/page.tsx`):
  - Hero section with name, tagline, photo/avatar
  - Featured projects grid (Tier 1 projects)
  - Supporting projects grid (Tier 2 projects)
  - About section (bio, skills, experience)
  - Contact section (email, GitHub, LinkedIn)
- [ ] Build project detail pages (`app/projects/[slug]/page.tsx`):
  - Project title and description
  - Tech stack badges with icons
  - Screenshot gallery with lightbox
  - Live URL and GitHub links
  - Embedded GIF/video demos for hero projects
  - "Back to projects" navigation
- [ ] Create `ProjectCard` component:
  - Thumbnail image
  - Title and short description
  - Tech stack tags
  - Hover effects (scale, glow)
  - Click to detail page
- [ ] Create `TechBadge` component with logos for React, Next.js, TypeScript, Rust, Tauri, etc.
- [ ] Create `ScreenshotGallery` component with lightbox modal
- [ ] Optimize all images (convert to WebP, compress)
- [ ] Add loading states and skeleton screens
- [ ] Implement dark mode toggle (default dark, optional light)
- [ ] Add smooth scroll navigation

## Phase 4: Polish & Optimization {#phase-4}

**Goal:** SEO, performance, accessibility, final polish.

- [ ] Add SEO metadata to all pages (title, description, keywords)
- [ ] Generate Open Graph images for social sharing (use @vercel/og)
- [ ] Add structured data (JSON-LD) for rich search results
- [ ] Optimize images with Next.js Image component
- [ ] Run Lighthouse audit and fix performance issues (aim for 90+ score)
- [ ] Test accessibility (keyboard navigation, screen readers, ARIA labels)
- [ ] Test responsive design on mobile, tablet, desktop
- [ ] Add animations (Framer Motion) for page transitions and scroll reveals
- [ ] Add analytics (Vercel Analytics or Google Analytics)
- [ ] Create custom 404 page
- [ ] Test all links (live URLs, GitHub, social links)
- [ ] Spellcheck and proofread all copy

## Phase 5: Deploy & Launch {#phase-5}

**Goal:** Deploy to production, configure domain, announce.

- [ ] Push to GitHub (`omiron33/portfolio`)
- [ ] Deploy to Vercel
- [ ] Configure custom domain (e.g., shanefisher.dev or omiron33.com)
- [ ] Set up SSL certificate (automatic via Vercel)
- [ ] Test production deployment on multiple devices
- [ ] Submit sitemap to Google Search Console
- [ ] Share portfolio URL on GitHub profile README
- [ ] Share on LinkedIn, Twitter/X, relevant communities
- [ ] Update resume with portfolio link
- [ ] Monitor analytics for first week

## Outcomes

- Professional portfolio website live at custom domain
- All 5 projects showcased with compelling visuals
- SEO-optimized for discoverability
- High Lighthouse performance score (90+)
- Responsive design working on all devices
- Social sharing with proper OG images
- Analytics tracking visitor engagement

## Parallel / Unblock Options

- Phase 1 asset collection can run in parallel for each project (use Task tool for parallel screenshot gathering)
- Phase 3 component development can be parallelized (ProjectCard, TechBadge, Gallery built independently)
- Phase 4 SEO and accessibility work can run in parallel with performance optimization

## Orchestration: OpenClaw + Gastown + Gemini UI Pipeline

### AI-Driven UI Development

This project should be **orchestrated through OpenClaw/Gastown**, not hand-coded from scratch. The orchestration pattern here becomes a **reusable template** for all future UI projects.

**Pipeline:**
1. **Nano Banana Pro** (via OpenClaw Gemini API key) — Generate UI reference screenshots and design mockups. Nano Banana can produce high-fidelity visual references that serve as targets for implementation.
2. **Gemini** (via same API key) — Implement frontend code from the visual references. Gemini excels at translating design screenshots into clean React/Tailwind code.
3. **Claude/Codex** (via Rook/concierge) — Architecture, data layer, integration, and code review.

**Workflow:**
```
[Design Brief] → Nano Banana Pro → [UI Screenshots/Mockups]
                                          ↓
                                    Gemini → [React/Tailwind Code]
                                          ↓
                                    Claude/Codex → [Integration, Polish, Deploy]
```

**OpenClaw Orchestration:**
- Create OpenClaw cron job `portfolio-ui-gen` that:
  1. Reads design brief from `plans/portfolio-website.md`
  2. Calls Nano Banana Pro to generate page mockups
  3. Passes mockups to Gemini to generate component code
  4. Saves output to `portfolio-site/generated/` for review
- Track each generation run with metadata (model, prompt, output path)
- Maintain a `ui-gen-history.json` log of all generations for reproducibility

**Reusable Pattern:**
This orchestration should be documented as a **UI Generation Runbook** so we can call on it for:
- Cipherphall landing page
- Any future marketing sites
- In-game UI improvements
- Component library design iterations

### Gastown Execution

- Formula: `portfolio-website` — run phases via convoy
- Polecats handle asset collection and screenshot capture in parallel
- Gemini handles frontend implementation (Phase 3)
- Claude handles architecture decisions and integration (Phase 2, 4, 5)
- Rook coordinates the full pipeline as concierge

## Notes

- EXCLUDE perbot from showcase (private, never referenced publicly)
- Maintain dark cyberpunk aesthetic consistent with Cipherphall brand
- Prioritize visual impact (screenshots, GIFs) over text-heavy descriptions
- Keep tech stack current and accurate
- Consider adding "Featured In" section if projects gain external recognition
- **Track all UI generation runs** — model used, prompt, output, accepted/rejected — for iterative improvement
