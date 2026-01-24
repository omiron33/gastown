// src/app/combat/grid/lineOfSight.ts
// Line of sight and cover calculations for combat

import type { HexCoord, HexTile, CoverType } from "../types";
import { hexLine, getTile, hexDistance, hexNeighbors, hexKey } from "./hexGrid";

// ============================================================================
// Line of Sight
// ============================================================================

/** Check if there's clear line of sight between two hexes */
export function hasLineOfSight(
  from: HexCoord,
  to: HexCoord,
  grid: Map<string, HexTile>
): boolean {
  const line = hexLine(from, to);

  // Check each hex along the line (excluding start and end)
  for (let i = 1; i < line.length - 1; i++) {
    const tile = getTile(grid, line[i]);
    if (!tile) return false;

    // Blocked tiles block LOS
    if (tile.type === "blocked") return false;

    // Full cover blocks LOS (but not half cover)
    if (tile.coverType === "full" || tile.coverType === "hardened") {
      return false;
    }
  }

  return true;
}

/** Get all visible hexes from a position within range */
export function getVisibleHexes(
  position: HexCoord,
  range: number,
  grid: Map<string, HexTile>
): HexCoord[] {
  const visible: HexCoord[] = [];

  for (let q = -range; q <= range; q++) {
    for (let r = Math.max(-range, -q - range); r <= Math.min(range, -q + range); r++) {
      const target: HexCoord = { q: position.q + q, r: position.r + r };
      const tile = getTile(grid, target);

      if (tile && hasLineOfSight(position, target, grid)) {
        visible.push(target);
      }
    }
  }

  return visible;
}

/** Check if a unit can see another unit */
export function canSeeUnit(
  observerPos: HexCoord,
  targetPos: HexCoord,
  sightRange: number,
  grid: Map<string, HexTile>
): boolean {
  const distance = hexDistance(observerPos, targetPos);
  if (distance > sightRange) return false;

  return hasLineOfSight(observerPos, targetPos, grid);
}

// ============================================================================
// Cover Calculations
// ============================================================================

/** Get the cover a defender has relative to an attacker */
export function getCoverBetween(
  attacker: HexCoord,
  defender: HexCoord,
  grid: Map<string, HexTile>
): CoverType {
  const defenderTile = getTile(grid, defender);
  if (!defenderTile) return "none";

  // Check the hex the defender is standing on
  if (defenderTile.coverType !== "none") {
    return defenderTile.coverType;
  }

  // Check adjacent hexes for cover that might protect from this angle
  const line = hexLine(attacker, defender);
  if (line.length < 2) return "none";

  // Check the hex just before the defender
  const adjacentToDefender = line[line.length - 2];
  const adjacentTile = getTile(grid, adjacentToDefender);

  if (adjacentTile) {
    // If there's a blocked tile or cover between attacker and defender
    if (adjacentTile.coverType === "hardened" || adjacentTile.coverType === "full") {
      return adjacentTile.coverType;
    }
    if (adjacentTile.coverType === "half") {
      return "half";
    }
    if (adjacentTile.type === "blocked") {
      return "full"; // Walls provide full cover
    }
  }

  // Check if defender has cover from any adjacent tile relative to attacker direction
  const neighbors = hexNeighbors(defender);
  for (const neighbor of neighbors) {
    const neighborTile = getTile(grid, neighbor);
    if (!neighborTile) continue;

    // Check if this neighbor is between attacker and defender
    const attackerToNeighbor = hexDistance(attacker, neighbor);
    const attackerToDefender = hexDistance(attacker, defender);

    if (attackerToNeighbor < attackerToDefender) {
      if (neighborTile.coverType === "hardened") return "hardened";
      if (neighborTile.coverType === "full") return "full";
      if (neighborTile.coverType === "half") return "half";
      if (neighborTile.type === "blocked") return "full";
    }
  }

  return "none";
}

/** Calculate dodge bonus from cover */
export function getCoverDodgeBonus(cover: CoverType): number {
  switch (cover) {
    case "none": return 0;
    case "half": return 25;
    case "full": return 50;
    case "hardened": return 50;
  }
}

/** Calculate damage reduction from cover */
export function getCoverDamageReduction(cover: CoverType): number {
  switch (cover) {
    case "none": return 0;
    case "half": return 0;
    case "full": return 0;
    case "hardened": return 20;
  }
}

// ============================================================================
// Elevation
// ============================================================================

/** Calculate elevation bonus for hit chance */
export function getElevationBonus(
  attackerPos: HexCoord,
  defenderPos: HexCoord,
  grid: Map<string, HexTile>
): number {
  const attackerTile = getTile(grid, attackerPos);
  const defenderTile = getTile(grid, defenderPos);

  if (!attackerTile || !defenderTile) return 0;

  const elevationDiff = attackerTile.elevation - defenderTile.elevation;

  // Higher ground = bonus, lower = penalty
  if (elevationDiff > 0) {
    return 10; // +10% hit chance from high ground
  } else if (elevationDiff < 0) {
    return -5; // -5% hit chance from low ground
  }

  return 0;
}

// ============================================================================
// Flanking
// ============================================================================

/** Check if attacker is flanking defender */
export function isFlankingTarget(
  attackerPos: HexCoord,
  defenderPos: HexCoord,
  defenderFacing: number, // Direction index 0-5
  grid: Map<string, HexTile>
): boolean {
  // Calculate direction from defender to attacker
  const dq = attackerPos.q - defenderPos.q;
  const dr = attackerPos.r - defenderPos.r;

  // Determine which direction the attack is coming from
  let attackDirection = 0;
  if (dq > 0 && dr === 0) attackDirection = 0;        // East
  else if (dq > 0 && dr < 0) attackDirection = 1;     // Northeast
  else if (dq === 0 && dr < 0) attackDirection = 2;   // Northwest
  else if (dq < 0 && dr === 0) attackDirection = 3;   // West
  else if (dq < 0 && dr > 0) attackDirection = 4;     // Southwest
  else if (dq === 0 && dr > 0) attackDirection = 5;   // Southeast
  else attackDirection = Math.floor(Math.atan2(dr, dq) / (Math.PI / 3) + 3) % 6;

  // Check if attack is from behind (opposite to facing +/- 1)
  const oppositeDirection = (defenderFacing + 3) % 6;
  const diff = Math.abs(attackDirection - oppositeDirection);

  return diff <= 1 || diff >= 5; // Adjacent to opposite direction
}

/** Get flanking damage bonus */
export function getFlankingBonus(isFlanking: boolean): number {
  return isFlanking ? 25 : 0; // +25% damage when flanking
}

// ============================================================================
// Detection
// ============================================================================

/** Get sight cones for enemy detection */
export function getSightCone(
  position: HexCoord,
  facing: number,
  range: number,
  angleWidth: number, // In hex directions (1-3)
  grid: Map<string, HexTile>
): HexCoord[] {
  const visible = getVisibleHexes(position, range, grid);

  return visible.filter((hex) => {
    if (hexKey(hex) === hexKey(position)) return true;

    const dq = hex.q - position.q;
    const dr = hex.r - position.r;

    // Approximate direction
    let direction = 0;
    if (dq > 0 && dr === 0) direction = 0;
    else if (dq > 0 && dr < 0) direction = 1;
    else if (dq === 0 && dr < 0) direction = 2;
    else if (dq < 0 && dr === 0) direction = 3;
    else if (dq < 0 && dr > 0) direction = 4;
    else if (dq === 0 && dr > 0) direction = 5;
    else {
      const angle = Math.atan2(dr, dq);
      direction = Math.floor((angle + Math.PI) / (Math.PI / 3)) % 6;
    }

    // Check if within angle width
    const diff = Math.abs(direction - facing);
    return diff <= angleWidth || diff >= (6 - angleWidth);
  });
}
