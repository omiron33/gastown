# Cipherfall MVP – Cardboard Cyberdeck Migration Spec

## Reference Game: Card Hunter (Blue Manchu, 2013)

This migration explicitly references **Card Hunter** as the structural and visual inspiration.

---

## Visual Reference – Character Standees

![Card Hunter Standees](./card_hunter_standees.png)

These images represent the *cardboard standee* concept:
- Flat front-facing art
- Irregular silhouette
- Physical presence without full 3D meshes

---

## Visual Reference – Boards

![Card Hunter Board](./card_hunter_board.png)

Boards are treated as tabletop dioramas with:
- Clear grid
- Board-as-world framing
- Limited verticality

---

## Goal

Migrate Cipherfall / Cipherphall to a **Card Hunter–style cyberpunk tabletop system**
optimized for MVP speed and AI-assisted content generation.

---

## Core Design Shift

From:
- Fully modeled characters
- Open-world assumptions

To:
- Tabletop boards
- Procedural cardboard standees
- Grid combat + free hub movement

---

## Character System

Characters are rendered as **procedural standees**:
- PNG + alpha
- Optional emissive mask
- Fake cardboard thickness
- Hop movement only

No Blender required for characters.

---

## Boards

Boards are authored as low-poly GLBs:
- One board = one arena or hub
- Cyberpunk diorama aesthetic
- Floating in void

---

## MVP Definition

MVP is achieved when:
1. Hub board loads
2. Player standee moves freely
3. Combat board loads
4. Grid combat triggers
5. Hop animation plays
6. One enemy loop exists
7. Cyberdeck UI frames the scene

---

This architecture is **ship-first, AI-friendly, and scope-controlled**.
