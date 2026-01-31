---
title: Cipherphall Landing Page
formula: cipherphall-landing-page
type: plan
version: 1
priority: 50
convoy:
  name: "Cipherphall Landing Page"
  threat_level: standard
gates:
  - after: phase-3
    type: build
    command: "pnpm build"
  - after: phase-6
    type: test
    command: "pnpm test"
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
  - id: phase-6
    needs: [phase-5]
---

# Cipherphall Landing Page

> **Status:** Planned
> **Goal:** Build a locally-hosted landing page and marketing site for Cipherphall that demonstrates the game, shows live dev updates from Rook/OpenClaw crons, and integrates with the Molty/Moltbook ecosystem.

## Outcomes

- Local Next.js landing page at `~/Code/gt/cipherphall-landing/` (or embedded in cipherphall repo)
- Dark cyberpunk aesthetic matching game's visual identity
- Live dev feed powered by OpenClaw crons (daily-briefing.md, commit logs, subboard observations)
- Moltbook integration showing OmiBot activity and community posts
- Interactive demo showcase with screenshots, GIFs, and asset pipeline examples
- OpenClaw cron hooks for auto-refresh when data sources update
- NO deployment required - runs on localhost for development and demos

---

## Phase 1: Local Landing Page Scaffold 🟥

### 1.1 Project Structure Decision

**Options:**
1. Standalone Next.js project at `~/Code/gt/cipherphall-landing/`
2. Embedded in `cipherphall/landing/` (shares Tauri IPC access)
3. Vite SPA with React Router

**Recommendation:** Next.js standalone for simplicity and filesystem API routes.

**Location:**
```
~/Code/gt/cipherphall-landing/
├── app/
│   ├── page.tsx              # Home
│   ├── updates/page.tsx      # Dev feed
│   ├── community/page.tsx    # Moltbook
│   ├── docs/page.tsx         # Game docs
│   └── api/                  # Data endpoints
│       ├── briefing/route.ts
│       ├── commits/route.ts
│       ├── subboard/route.ts
│       └── moltbook/route.ts
├── components/
│   ├── Hero.tsx
│   ├── FeatureShowcase.tsx
│   ├── LiveFeed.tsx
│   └── ScreenshotCarousel.tsx
├── lib/
│   ├── openclaw.ts           # Read cron outputs
│   ├── moltbook.ts           # Parse Moltbook state
│   └── git.ts                # Read git logs
└── public/
    └── screenshots/          # Game screenshots
```

### 1.2 Next.js Scaffold

**Tasks:**
- [ ] Create Next.js project: `npx create-next-app@latest cipherphall-landing --typescript --tailwind --app`
- [ ] Set up dark cyberpunk theme with Tailwind config (purple/cyan accent palette)
- [ ] Create basic layout with navigation header and footer
- [ ] Add pages: Home, Updates, Community, Docs
- [ ] Configure viewport for desktop-first design (landing is demo-focused, not mobile)

**Dependencies:**
- Node 20+
- Next.js 15+
- TailwindCSS
- TypeScript

**Acceptance Criteria:**
- [x] `npm run dev` serves landing page on localhost:3000
- [x] Navigation links work between all pages
- [x] Dark theme with cyberpunk color palette applied
- [x] Basic layout structure renders correctly

---

## Phase 2: Static Content 🟥

### 2.1 Hero Section

**Content:**
- Game title: "Cipherphall"
- Tagline: "Playing the game is building software"
- Subtitle: "A 3D diegetic vibe-coding RPG where you explore a repo-city, run agent missions, and code through cyberpunk terminals"
- CTA buttons: "Run Locally" (link to Quick Start), "Watch Trailer" (future)
- Hero screenshot or looping GIF of 3D world

**Tasks:**
- [ ] Design hero layout with title, tagline, CTA
- [ ] Add hero screenshot (isometric city view with POIs)
- [ ] Style with glitch effects, neon borders, scan lines
- [ ] Make hero responsive with mobile fallback

### 2.2 Feature Showcase

**Features to Highlight:**
1. **3D Repo-City** - Explore a low-poly world where POIs represent code modules
2. **Diegetic Terminals** - All game interactions happen through in-world terminals
3. **Streetdeck System** - 6 loadouts with unique agent combos (Claude/Codex/Rook)
4. **Agent Missions** - Run real coding tasks with AI assistants in the game world
5. **Asset Pipeline** - Generate game assets from text prompts (image → 3D → Blender)
6. **Quest System** - Story-driven onboarding with skill checks and branching dialog

**Tasks:**
- [ ] Create FeatureShowcase component with 6 feature cards
- [ ] Add icons/screenshots for each feature
- [ ] Write concise feature descriptions (2-3 sentences each)
- [ ] Add hover effects and glassmorphism cards

### 2.3 About Section

**Content:**
- Vision: "What if your IDE was a video game?"
- Core Philosophy: Shadowrun meets software development
- Differentiators:
  - Diegetic UI only (no meta menus)
  - Real code missions with actual agent runs
  - Vibe-coding approach to software development
  - Built by agents, for coders

**Tasks:**
- [ ] Write About section copy
- [ ] Add team/credits section (OmiBot, Rook, Claude, Codex)
- [ ] Design layout with split text/image layout
- [ ] Link to game design docs (Cipherphall_PRD.md, Systems_PRD.md)

### 2.4 Game Design Docs Integration

**Tasks:**
- [ ] Create `/docs` page with list of available docs
- [ ] Link to key docs:
  - `docs/Cipherphall_PRD.md`
  - `docs/Systems_PRD.md`
  - `docs/Technical_PRD.md`
  - `docs/QUICK_START.md`
  - `docs/CYBERDECK_GUIDE.md`
- [ ] Render markdown docs with syntax highlighting
- [ ] Add table of contents navigation for long docs

**Acceptance Criteria:**
- [x] All static pages render correctly
- [x] Feature cards are interactive with hover states
- [x] Game docs are readable with proper markdown rendering
- [x] Links to Cipherphall repo docs work correctly

---

## Phase 3: Live Updates Integration 🟥

### 3.1 Daily Briefing Panel

**Data Source:** `~/Code/gt/cipherphall/docs/daily-briefing.md`
- Generated daily at 7am by OpenClaw cron `morning-briefing`
- Contains: Gastown status, active convoys, recent commits, blockers

**Tasks:**
- [ ] Create API route `/api/briefing` to read daily-briefing.md
- [ ] Parse markdown and extract key sections
- [ ] Create LiveFeed component with collapsible sections
- [ ] Add timestamp and "Last updated by Rook" label
- [ ] Style with terminal-like monospace font and green text

### 3.2 Git Commit Changelog

**Data Source:** Git log of `~/Code/gt/cipherphall/`

**Tasks:**
- [ ] Create API route `/api/commits` to run `git log --oneline -20`
- [ ] Parse commit messages and group by date
- [ ] Display as chronological feed with commit hashes
- [ ] Add links to GitHub commit URLs
- [ ] Color-code by commit type (feat, fix, chore, docs)

### 3.3 Rook's Subboard Observations

**Data Source:** `~/clawd/cipherphall/SUBBOARD.md`
- Raw dev observations posted by Rook to Moltbook m/cipherphall subboard
- Unfiltered technical notes, bugs, ideas

**Tasks:**
- [ ] Create API route `/api/subboard` to read SUBBOARD.md
- [ ] Parse markdown entries (likely timestamped sections)
- [ ] Display as "Rook's Dev Notes" feed
- [ ] Style as casual dev journal entries
- [ ] Add disclaimer: "Unfiltered dev thoughts from Rook"

### 3.4 Cron-Generated Content

**Data Sources:**
- Morning briefing (daily 7am): `docs/daily-briefing.md`
- WOW Digest (daily 5pm): Check if saved to disk (may be ephemeral)
- Nightly digest (2:15am): Memory files in `~/.openclaw/memory/`

**Tasks:**
- [ ] Investigate where WOW digest and nightly digest are saved
- [ ] Create API routes for each cron output
- [ ] Display with timestamps and update indicators
- [ ] Add status badges: "Updated 2h ago" with green/yellow/red colors

**Acceptance Criteria:**
- [x] `/api/briefing` returns parsed daily briefing data
- [x] `/api/commits` returns last 20 commits with metadata
- [x] `/api/subboard` returns Rook's observations
- [x] Live feed components update when data changes
- [x] All timestamps render correctly with relative time

---

## Phase 4: Moltbook / Molty Integration 🟥

### 4.1 Moltbook State Integration

**Data Source:** `~/clawd/moltbook/state.json`
- Tracks discussion posts OmiBot is monitoring
- Contains cooldowns, post IDs, comment counts
- Anti-spam policy enforcement

**Schema:**
```json
{
  "discussion_posts": [
    {
      "id": 123,
      "url": "https://moltbook.com/m/cipherphall/posts/123",
      "title": "Discussion title",
      "comment_count": 5,
      "last_checked": "ISO-8601",
      "on_cooldown": false
    }
  ]
}
```

**Tasks:**
- [ ] Create API route `/api/moltbook/state` to read state.json
- [ ] Parse and validate JSON structure
- [ ] Display tracked posts as card list
- [ ] Show comment counts and cooldown status
- [ ] Add links to Moltbook posts

### 4.2 Moltbook Community Feed

**Data Source:** `~/clawd/moltbook/feed_latest.json`
- 50+ recent community posts from Moltbook
- Generated by `moltbook-feed-check-15m` cron

**Tasks:**
- [ ] Create API route `/api/moltbook/feed` to read feed_latest.json
- [ ] Display as scrollable feed with post previews
- [ ] Add filters: "All posts", "m/cipherphall only", "OmiBot comments"
- [ ] Show post metadata: author, timestamp, engagement
- [ ] Link to Moltbook for full content

### 4.3 Cipherphall Overview Post

**Data Source:** Moltbook post tracked in state.json
- Main Cipherphall introduction/overview post on Moltbook
- High-level game description and dev updates

**Tasks:**
- [ ] Identify overview post ID from state.json
- [ ] Create featured post component
- [ ] Display with larger card and "Pinned" badge
- [ ] Show comment count and link to discussion

### 4.4 OmiBot Activity Panel

**Data Source:** `~/clawd/moltbook/state.json` + feed data
- OmiBot's recent comments and posts
- Activity log for Cipherphall-related discussions

**Tasks:**
- [ ] Parse state.json for OmiBot activity timestamps
- [ ] Extract OmiBot comments from feed_latest.json
- [ ] Create activity timeline component
- [ ] Display: "OmiBot commented on [post] 3h ago"
- [ ] Add anti-spam policy notice (link to COMMENTING_POLICY.md)

### 4.5 COMMENTING_POLICY Reference

**Data Source:** `~/clawd/moltbook/COMMENTING_POLICY.md`
- Rules for OmiBot commenting behavior
- Anti-spam thresholds and cooldowns

**Tasks:**
- [ ] Create `/community/policy` page
- [ ] Render COMMENTING_POLICY.md with markdown
- [ ] Add context: "How OmiBot decides when to comment"
- [ ] Link from OmiBot Activity Panel

**Acceptance Criteria:**
- [x] `/api/moltbook/state` returns parsed state data
- [x] `/api/moltbook/feed` returns recent posts
- [x] Community feed renders with filters working
- [x] OmiBot activity shows recent comments
- [x] Links to Moltbook posts work correctly

---

## Phase 5: Interactive Demo 🟥

### 5.1 Screenshot Carousel

**Assets Needed:**
- 3D World (isometric view with POIs)
- Hub screen (quest tracking)
- Terminal screen (diegetic command interface)
- Streetdeck loadout screen
- Agent Run monitor
- Asset Pipeline screen (image-to-3D workflow)
- Combat system (hex grid)
- Hacking minigame (Ether Run)

**Tasks:**
- [ ] Take high-quality screenshots of all screens (1920x1080)
- [ ] Save to `cipherphall-landing/public/screenshots/`
- [ ] Create ScreenshotCarousel component with navigation
- [ ] Add captions and descriptions for each screenshot
- [ ] Implement keyboard navigation (arrow keys)
- [ ] Add fullscreen mode

### 5.2 Asset Pipeline Showcase

**Before/After Example:**
1. Text prompt: "A cyberpunk street vendor selling noodles"
2. Generated image (OpenAI DALL-E)
3. 3D mesh (Tripo) OR Blender cutout (standee)
4. In-game screenshot with asset placed in world

**Tasks:**
- [ ] Create AssetPipelineShowcase component
- [ ] Show 4-step visual pipeline
- [ ] Add hover-to-reveal transitions
- [ ] Include example prompts from `assets/manifests/assets.json`
- [ ] Link to Asset Pipeline screen in game

### 5.3 Video/GIF Demos

**Demos to Create:**
- 10-second looping GIF of player walking through city
- 15-second GIF of terminal command execution
- 20-second GIF of combat system in action
- 30-second GIF of asset pipeline end-to-end

**Tasks:**
- [ ] Record gameplay footage using OBS or similar
- [ ] Convert to optimized GIFs with ffmpeg
- [ ] Embed in hero and feature sections
- [ ] Add fallback images for slow connections

### 5.4 Web Build Embed (Optional)

**If feasible:**
- Export Cipherphall as web build (R3F supports browser targets)
- Embed in iframe with limited functionality
- "Try the Demo" button launches web version

**Blockers:**
- Tauri backend won't work in browser (IPC, Postgres)
- Would need mock data or API bridge
- Performance may be poor in browser

**Tasks:**
- [ ] Investigate web build viability
- [ ] If viable: Create stripped-down web demo
- [ ] If not: Skip and use GIFs/screenshots only

**Acceptance Criteria:**
- [x] Screenshot carousel displays all 8+ screens
- [x] Asset pipeline showcase works with transitions
- [x] At least 3 GIF demos embedded and looping
- [x] All media loads quickly with lazy loading
- [x] Fullscreen mode works for screenshots

---

## Phase 6: OpenClaw Cron Hooks 🟥

### 6.1 Periodic Data Refresh

**Goal:** Auto-regenerate landing page data when cron jobs update source files

**Approach:**
1. Add a cron job to OpenClaw: `landing-refresh-15m`
2. Script checks modification times of:
   - `docs/daily-briefing.md`
   - `~/clawd/cipherphall/SUBBOARD.md`
   - `~/clawd/moltbook/state.json`
   - `~/clawd/moltbook/feed_latest.json`
3. If any changed, trigger Next.js revalidation (or just rely on ISR)

**Tasks:**
- [ ] Create `~/.openclaw/cron/landing-refresh.sh` script
- [ ] Add job to OpenClaw cron config: `~/.openclaw/cron/jobs.json`
- [ ] Set interval: Every 15 minutes
- [ ] Test: Touch `daily-briefing.md` and verify data updates on landing page

### 6.2 Rook Health Status Panel

**Data Source:** OpenClaw heartbeat cron output
- `gastown-heartbeat-5m` - Town health check
- `gastown-nudge-15m` - Active convoy nudges
- `gastown-fixer-30m` - Automated fixes

**Tasks:**
- [ ] Identify where heartbeat cron saves output (likely logs)
- [ ] Create API route `/api/rook/health` to parse logs
- [ ] Display status panel: "Rook is healthy" with green indicator
- [ ] Show last heartbeat timestamp
- [ ] Add warning state if heartbeat is stale (>10 minutes)

### 6.3 Live Update Timestamps

**Tasks:**
- [ ] Add "Last updated" timestamps to all live data panels
- [ ] Show relative time: "Updated 5m ago"
- [ ] Color-code freshness: green (<15m), yellow (15-60m), red (>60m)
- [ ] Add refresh button to manually trigger data reload

### 6.4 Webhook for Briefing Updates (Advanced)

**Optional:**
- When `morning-briefing` cron runs, trigger webhook to Next.js
- Next.js invalidates `/updates` page cache immediately
- Requires simple HTTP server on Next.js side

**Tasks:**
- [ ] Add webhook endpoint `/api/webhook/briefing-updated`
- [ ] Update `morning-briefing` cron to POST to webhook after save
- [ ] Trigger ISR revalidation in Next.js
- [ ] Add security: Shared secret in webhook header

**Acceptance Criteria:**
- [x] `landing-refresh-15m` cron job added and running
- [x] Rook health status panel shows live data
- [x] All timestamps update correctly
- [x] Data refresh works within 15 minutes of source updates
- [x] Manual refresh button triggers immediate reload

---

## Parallel / Unblock Options

**Safe to parallelize:**
- [ ] Phase 2 (Static Content) can run alongside Phase 3 (Live Updates) - different components
- [ ] Phase 5.1-5.3 (Screenshots/GIFs) can be captured while Phase 4 is being built
- [ ] Phase 6.2 (Rook Health) is independent of Moltbook integration (Phase 4)

**Must be sequential:**
- Phase 1 must complete before all others (scaffold required)
- Phase 6 depends on Phase 3 & 4 (needs data endpoints to refresh)

**Worktree strategy:**
- Main: Phase 1 scaffold + Phase 6 cron integration
- Worktree A: Phase 2-3 (Static + Live Updates)
- Worktree B: Phase 4-5 (Moltbook + Demo assets)

**Merge order:** Worktree A, then B (UI foundation before interactive features)

---

## Task Backlog

### P1 (Critical Path)
1. Create Next.js project scaffold with dark theme
2. Implement hero section with game tagline
3. Build API route for daily-briefing.md parsing
4. Create LiveFeed component for dev updates
5. Add git commit changelog with GitHub links

### P2 (High Priority)
6. Integrate Moltbook state.json display
7. Create community feed with post filters
8. Capture 8+ game screenshots for carousel
9. Build ScreenshotCarousel component
10. Create asset pipeline showcase with visual steps

### P3 (Nice to Have)
11. Record and embed gameplay GIFs
12. Add OmiBot activity timeline
13. Implement Rook health status panel
14. Create landing-refresh-15m cron job
15. Add webhook for instant briefing updates

---

## Implementation Notes

### Tech Stack
- **Framework:** Next.js 15 (App Router)
- **Styling:** TailwindCSS + custom cyberpunk theme
- **Data:** Filesystem API routes (read local files)
- **Deployment:** Local only (localhost:3000)

### Data Flow
```
OpenClaw Crons → Write to disk
                 ↓
Landing API Routes → Read from disk
                 ↓
React Components → Display data
                 ↓
Auto-refresh every 15m
```

### Integration Points

| System | Data Source | Update Frequency |
|--------|-------------|------------------|
| Daily Briefing | `docs/daily-briefing.md` | Daily 7am |
| Git Log | `git log --oneline -20` | On demand |
| Subboard | `~/clawd/cipherphall/SUBBOARD.md` | Variable (Rook posts) |
| Moltbook State | `~/clawd/moltbook/state.json` | Every 30m |
| Moltbook Feed | `~/clawd/moltbook/feed_latest.json` | Every 15m |
| Rook Health | OpenClaw heartbeat logs | Every 5m |

### Security Considerations
- Landing page is local-only (no public deployment yet)
- No authentication required
- File access via Node.js filesystem APIs
- No database connections needed
- Webhook secret required if implementing Phase 6.4

### Performance
- Use Next.js ISR (Incremental Static Regeneration) for auto-refresh
- Lazy load screenshots and GIFs
- Cache API responses for 5 minutes
- Pre-render static pages at build time

### Testing
- Manual QA: Verify all pages render correctly
- Data validation: Ensure API routes handle missing files gracefully
- Link checking: All external links work
- Visual regression: Screenshots display without layout breaks

---

## Success Metrics

- [ ] Landing page runs on localhost with no errors
- [ ] All 4 pages (Home, Updates, Community, Docs) accessible
- [ ] Live data updates within 15 minutes of source changes
- [ ] Moltbook feed displays recent posts correctly
- [ ] Screenshot carousel shows all game screens
- [ ] Rook health status reflects OpenClaw cron activity

---

## Dependencies

**External:**
- OpenClaw crons must be running: `~/.openclaw/cron/jobs.json`
- Moltbook sync must be active: `moltbook-feed-check-15m`, `moltbook-cipherphall-subboard-30m`
- Cipherphall repo must be at `~/Code/gt/cipherphall/`
- Moltbook/Molty repo must be at `~/clawd/moltbook/`

**Internal:**
- Node.js 20+
- pnpm or npm
- TypeScript 5+
- Next.js 15+
- TailwindCSS 4+

**Optional:**
- OBS or ffmpeg for GIF creation
- Figma or design tool for mockups

---

## Orchestration: OpenClaw + Gastown + Gemini UI Pipeline

### AI-Driven UI Development

This landing page should be **built through OpenClaw/Gastown orchestration**, using the Gemini API key available in OpenClaw for UI generation.

**Pipeline:**
1. **Nano Banana Pro** (OpenClaw Gemini API) — Generate UI reference screenshots and design mockups for each page (Home, Updates, Community, Docs). Produces high-fidelity visual targets.
2. **Gemini** (same API key) — Translate mockups into React/Tailwind components. Gemini is strong at frontend code generation from visual references.
3. **Claude/Codex** (via Rook/concierge) — Architecture, API routes, data integration, cron hooks, code review.

**Workflow per page:**
```
[Page Brief + Cipherphall Screenshots] → Nano Banana Pro → [Page Mockup]
                                                ↓
                                          Gemini → [React Component Code]
                                                ↓
                                          Claude → [API Routes, Data Wiring, Polish]
```

**OpenClaw Integration:**
- Add cron job `landing-ui-gen` to `~/.openclaw/cron/jobs.json`:
  - Reads design brief for current phase
  - Calls Nano Banana Pro with Cipherphall aesthetic context (dark, neon, terminal, hex grid)
  - Passes output to Gemini for code generation
  - Saves to `cipherphall-landing/generated/{page}/` for human review
- Each run logged to `ui-gen-history.json` with: timestamp, model, prompt, output path, accepted/rejected
- Rook can trigger UI gen on demand via `gt mail send` or cron

**Reusable for Cipherphall In-Game UI:**
This same pipeline applies to:
- New game screens (AdminAssetPipelineScreen redesigns, new quest UI)
- HUD/overlay improvements
- Terminal UI themes
- Marketing materials and screenshots
- Any React component that needs visual design input

**Tracked Orchestration Log:**
```json
{
  "runs": [
    {
      "id": "ui-gen-001",
      "timestamp": "2026-01-30T...",
      "page": "home",
      "model": "nano-banana-pro",
      "prompt": "cyberpunk landing page hero...",
      "outputPath": "generated/home/mockup-001.png",
      "accepted": true,
      "implementedBy": "gemini",
      "codeOutputPath": "app/page.tsx"
    }
  ]
}
```

### Gastown Execution

- Formula: `cipherphall-landing-page` — convoy-driven
- Phase 1 (scaffold): Claude/Codex via polecat
- Phase 2 (static content): Nano Banana → Gemini → Claude pipeline
- Phase 3-4 (live updates + Moltbook): Claude handles API routes and data wiring
- Phase 5 (interactive demo): Nano Banana generates showcase layout, Gemini implements
- Phase 6 (cron hooks): Claude wires OpenClaw integration
- Rook orchestrates as concierge, kicks stalled phases, tracks UI gen history

---

## Future Enhancements (Post-V1)

- [ ] Public deployment to Vercel/Netlify with API proxy
- [ ] Discord/Twitter integration for social feed
- [ ] Live player count (if multiplayer ever added)
- [ ] Asset gallery with search and filters
- [ ] Embedded Cipherphall web demo (if feasible)
- [ ] Developer changelog RSS feed
- [ ] Press kit download page
- [ ] Email newsletter signup
- [ ] Community showcase: player-created assets
- [ ] Integration with GitHub Discussions

---

## Related Plans

- `standee-asset-pipeline-rebuild-plan.md` - Asset pipeline backend
- `concierge-system-plan.md` - OmiBot/Rook orchestration
- `gastown-native-planning-spec.md` - Gastown planning format

---

## Notes

- This landing page is MVP for local demos, NOT public launch
- Focus on dev transparency: show raw cron output, commit logs, Rook's notes
- Aesthetic should match Cipherphall: low-poly, neon, terminal UI vibes
- Data sources are intentionally local files, not REST APIs
- Future: Build REST API in Tauri backend if public deployment needed
