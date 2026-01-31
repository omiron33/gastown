---
title: Clawdbot Install (Phase 1 Only)
formula: clawdbot-install-phase1
type: plan
version: 1
convoy:
  name: "Clawdbot Install Phase 1"
  threat_level: elevated
phases:
  - id: phase-1
---

# Clawdbot Install (Phase 1 Only)

> Status: Complete
> Priority: P0
> Owner: mayor
> Rig: cipherphall (Mac mini)
> Completed: 2026-01-26

## Goal
Install and configure Clawdbot on the Mac mini (same host as Gastown) following repo directions.

## Phase 1: Install & Verify {#phase-1}
- [x] Review Clawdbot README/install docs for requirements
- [x] Install dependencies + Clawdbot on Mac mini
- [x] Configure env/config and verify clean launch

## Definition of Done
- Clawdbot is installed and launchable from this system

## Deliverables
- Installation notes (commands + versions) in `docs/clawdbot-install-notes.md`

## Outcomes
- Clawdbot launches cleanly on the Mac mini
- Install steps captured for repeatability
