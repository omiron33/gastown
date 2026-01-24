# Cipherphall Quick Start Guide

Welcome to Cipherphall, a 3D diegetic vibe-coding RPG where every interaction happens through in-world terminals and physical objects. This guide will help you get started.

## What is Cipherphall?

Cipherphall is a teal-soaked, low-poly cyberpunk game where you explore a repo-city, run agent missions, and build your Streetdeck loadout. The game has no traditional menus or web-app HUDs—everything is accessed through terminals in the 3D world.

## Launching the Game

### Development Mode (Recommended)
```bash
pnpm install
pnpm dev:tauri
```

This launches the full Tauri app with persistence and agent run capabilities.

### Browser-Only Mode
```bash
pnpm dev:web
```
Set `VITE_USE_MOCKS=true` in your `.env` file to use mock data without the backend.

## Your First Steps

### 1. Explore Latchpoint Yard (The Hub)
When you start the game, you'll be in Latchpoint Yard—your home base. This is where you'll find essential terminals and services:

- **Mission Board** - Accept contracts and track quest progress
- **Clinic** - Purchase your Streetdeck and choose your class
- **Loadout Dock** - Manage your deck, inventory, and equipment
- **Vendor Stall** - Buy modules and programs (delivered as physical crates)
- **Agent Ops** - Launch Codex missions and monitor progress

### 2. Get Your First Contract
1. Click on the **Mission Board** terminal to interact
2. Type `missions` to see available contracts
3. Accept the onboarding contract: `mission accept onboarding`
4. Follow the quest objectives to learn the basics

### 3. Purchase a Streetdeck
Before you can run agent missions or specialize in a class, you need a Streetdeck:

1. Walk to the **Clinic** terminal
2. Type `streetdeck buy` to purchase (costs credits from quests)
3. Check your status: `streetdeck status`

### 4. Choose Your Class
Once you have a Streetdeck, pick your specialization:

- **Decker** - Precision hacking and terminal mastery
- **Fixer** - Social leverage, vendor control, quest routing
- **Architect** - World layout influence, long-term systems control

Use: `class set decker` (or `fixer` or `architect`)

### 5. Run Your First Agent Mission
1. Go to the **Agent Ops** terminal
2. Type `run start` to launch an agent run on the current repo
3. Or specify a repo: `run start --repo /path/to/repo`
4. Watch the stream for progress updates

## Core Concepts

### Diegetic Interaction
Everything in Cipherphall happens IN the world:
- No pop-up menus or overlay UI (except the optional Streetdeck AR at high deck tiers)
- All interactions are either clicking in the 3D world or typing terminal commands
- Physical rewards spawn as loot crates you must walk to and pick up

### Progression
- **Streetdeck Tiers** - Higher tiers unlock more module/program slots
- **Classes** - Specialize your playstyle and unlock unique abilities
- **Gear** - 100 items across 6 categories (modules, programs, cyberware, rigs, implants, consoles)
- **Skills** - 100 abilities you can slot into your active loadout
- **Decks** - 6 specialized loadouts (Delta Drift, Cascade Anchor, Lagoon Whisper, Ward Signal, Spine Relay, Market Pulse)

### Reward System
When you complete quests or buy items:
1. Physical loot crates spawn in the world near you
2. Walk into range and click to pick them up
3. Your inventory updates automatically
4. Equip new items at the **Loadout Dock**

### The Repo City
- Each git repository becomes a district block in the teal grid
- Gates teleport you between hub and repo districts
- Activity tiers and world modifiers affect danger levels

## What to Do Next

1. **Complete the onboarding quest chain** - This will teach you the core loops
2. **Experiment with terminals** - Type `help` at any terminal to see available commands
3. **Build your loadout** - Try different decks and equipment combinations
4. **Explore the world** - Click around, find Points of Interest (POIs), discover new terminals
5. **Run agent missions** - Use the Codex agent to perform actual repo work

## Getting Help

- Type `help` at any terminal to see available commands
- Check [TERMINAL_COMMANDS.md](./TERMINAL_COMMANDS.md) for full command reference
- Review [CONTROLS.md](./CONTROLS.md) for all keyboard and mouse controls
- Read the main [README.md](../README.md) for detailed game systems

## Troubleshooting

**Terminal won't accept input:**
- Press ESC to exit the terminal, then interact again
- Make sure you're clicked inside the terminal window

**Can't see my character:**
- Use mouse to rotate the camera
- Check that you're in the correct camera mode

**Agent runs won't start:**
- Ensure DATABASE_URL is set in your `.env` file
- Make sure the omi-db PostgreSQL container is running on port 5433
- Verify CODEX_CLI_CMD and related env vars are configured

**No loot crates appearing:**
- Rewards are physical objects—look around your character
- Walk to different spots in the hub to trigger spawns
- Check your inventory to confirm the items were added

---

**Welcome to the Grid, Runner. Jack in and make your mark.**
