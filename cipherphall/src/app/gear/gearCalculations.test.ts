// src/app/gear/gearCalculations.test.ts
// Unit tests for gear stat calculation functions

import { describe, it, expect } from "vitest";
import {
  calculateGearBonuses,
  calculateDerivedStats,
  compareItems,
} from "./GearContext";
import type { GearItem, BaseStats, GearStatModifiers, GearSlot } from "./types";
import { DEFAULT_BASE_STATS, DEFAULT_COMBAT_STATS } from "./types";

// ============================================================================
// Test Helpers
// ============================================================================

function makeItem(overrides: Partial<GearItem> & { slot: GearSlot }): GearItem {
  return {
    id: "tmpl-1",
    slug: "test-item",
    name: "Test Item",
    description: "A test item",
    rarity: "common",
    requiredLevel: 1,
    stats: {},
    instanceId: "inst-1",
    templateId: "tmpl-1",
    acquiredAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

function emptyEquipped(): Map<GearSlot, GearItem | null> {
  return new Map([
    ["head", null],
    ["shoulders", null],
    ["chest", null],
    ["hands", null],
    ["waist", null],
    ["legs", null],
    ["feet", null],
    ["back", null],
    ["mainHand", null],
    ["offHand", null],
  ]);
}

// ============================================================================
// calculateGearBonuses
// ============================================================================

describe("calculateGearBonuses", () => {
  it("returns empty bonuses when no gear equipped", () => {
    const equipped = emptyEquipped();
    const bonuses = calculateGearBonuses(equipped);
    expect(bonuses).toEqual({});
  });

  it("returns stats from a single equipped item", () => {
    const equipped = emptyEquipped();
    equipped.set(
      "head",
      makeItem({ slot: "head", stats: { perception: 3, hackPower: 1 } })
    );
    const bonuses = calculateGearBonuses(equipped);
    expect(bonuses).toEqual({ perception: 3, hackPower: 1 });
  });

  it("sums stats from multiple equipped items", () => {
    const equipped = emptyEquipped();
    equipped.set(
      "head",
      makeItem({ slot: "head", stats: { perception: 3 } })
    );
    equipped.set(
      "chest",
      makeItem({
        slot: "chest",
        instanceId: "inst-2",
        stats: { nerve: 2, armor: 5 },
      })
    );
    equipped.set(
      "hands",
      makeItem({
        slot: "hands",
        instanceId: "inst-3",
        stats: { control: 1, hackPower: 2 },
      })
    );
    const bonuses = calculateGearBonuses(equipped);
    expect(bonuses).toEqual({
      perception: 3,
      nerve: 2,
      armor: 5,
      control: 1,
      hackPower: 2,
    });
  });

  it("correctly sums overlapping stats", () => {
    const equipped = emptyEquipped();
    equipped.set(
      "head",
      makeItem({ slot: "head", stats: { perception: 3, hackPower: 1 } })
    );
    equipped.set(
      "hands",
      makeItem({
        slot: "hands",
        instanceId: "inst-2",
        stats: { perception: 2, hackPower: 3 },
      })
    );
    const bonuses = calculateGearBonuses(equipped);
    expect(bonuses).toEqual({ perception: 5, hackPower: 4 });
  });

  it("skips items with no stats", () => {
    const equipped = emptyEquipped();
    equipped.set("head", makeItem({ slot: "head", stats: {} }));
    const bonuses = calculateGearBonuses(equipped);
    expect(bonuses).toEqual({});
  });
});

// ============================================================================
// calculateDerivedStats
// ============================================================================

describe("calculateDerivedStats", () => {
  it("returns correct stats with no gear bonuses", () => {
    const stats = calculateDerivedStats(DEFAULT_BASE_STATS, {});
    expect(stats.perception).toBe(5);
    expect(stats.control).toBe(5);
    expect(stats.flow).toBe(5);
    expect(stats.nerve).toBe(5);
    expect(stats.reputation).toBe(0);
    // Combat stats from defaults
    expect(stats.armor).toBe(DEFAULT_COMBAT_STATS.armor);
    expect(stats.energy).toBe(DEFAULT_COMBAT_STATS.energy);
    expect(stats.critChance).toBe(DEFAULT_COMBAT_STATS.critChance);
    expect(stats.critDamage).toBe(DEFAULT_COMBAT_STATS.critDamage);
  });

  it("adds gear bonuses to base stats", () => {
    const bonuses: GearStatModifiers = {
      perception: 3,
      control: 1,
      armor: 10,
    };
    const stats = calculateDerivedStats(DEFAULT_BASE_STATS, bonuses);
    expect(stats.perception).toBe(8); // 5 + 3
    expect(stats.control).toBe(6); // 5 + 1
    expect(stats.armor).toBe(10); // 0 + 10
  });

  it("calculates effectiveHealth correctly", () => {
    const baseStats: BaseStats = { ...DEFAULT_BASE_STATS, nerve: 10 };
    const bonuses: GearStatModifiers = { armor: 20 };
    const stats = calculateDerivedStats(baseStats, bonuses);
    // effectiveHealth = nerve * (1 + armor/100) = 10 * (1 + 20/100) = 12
    expect(stats.effectiveHealth).toBe(12);
  });

  it("calculates effectiveDamage correctly", () => {
    const baseStats: BaseStats = { ...DEFAULT_BASE_STATS, control: 10 };
    const bonuses: GearStatModifiers = { critChance: 15, critDamage: 0.5 };
    const stats = calculateDerivedStats(baseStats, bonuses);
    // total critChance = 5 + 15 = 20, total critDamage = 1.5 + 0.5 = 2.0
    // effectiveDamage = control * (1 + (critChance/100) * (critDamage - 1))
    //                 = 10 * (1 + 0.20 * 1.0) = 10 * 1.2 = 12
    expect(stats.effectiveDamage).toBeCloseTo(12);
  });

  it("calculates effectiveSpeed correctly", () => {
    const baseStats: BaseStats = { ...DEFAULT_BASE_STATS, flow: 8 };
    const bonuses: GearStatModifiers = { cooldownReduction: 10 };
    const stats = calculateDerivedStats(baseStats, bonuses);
    // effectiveSpeed = flow * (1 + cooldownReduction/100) = 8 * (1 + 10/100) = 8.8
    expect(stats.effectiveSpeed).toBeCloseTo(8.8);
  });

  it("handles zero base stats", () => {
    const zeroStats: BaseStats = {
      perception: 0,
      control: 0,
      flow: 0,
      nerve: 0,
      reputation: 0,
    };
    const stats = calculateDerivedStats(zeroStats, {});
    expect(stats.effectiveHealth).toBe(0);
    expect(stats.effectiveDamage).toBe(0);
    expect(stats.effectiveSpeed).toBe(0);
  });
});

// ============================================================================
// compareItems
// ============================================================================

describe("compareItems", () => {
  it("shows all stats as positive when no current item", () => {
    const candidate = makeItem({
      slot: "head",
      stats: { perception: 3, hackPower: 1 },
    });
    const diffs = compareItems(null, candidate);
    expect(diffs).toEqual({ perception: 3, hackPower: 1 });
  });

  it("shows positive diffs for upgrades", () => {
    const current = makeItem({
      slot: "head",
      stats: { perception: 1 },
    });
    const candidate = makeItem({
      slot: "head",
      instanceId: "inst-2",
      stats: { perception: 3 },
    });
    const diffs = compareItems(current, candidate);
    expect(diffs).toEqual({ perception: 2 });
  });

  it("shows negative diffs for downgrades", () => {
    const current = makeItem({
      slot: "head",
      stats: { perception: 5, hackPower: 3 },
    });
    const candidate = makeItem({
      slot: "head",
      instanceId: "inst-2",
      stats: { perception: 2 },
    });
    const diffs = compareItems(current, candidate);
    expect(diffs).toEqual({ perception: -3, hackPower: -3 });
  });

  it("shows mixed diffs (some up, some down)", () => {
    const current = makeItem({
      slot: "chest",
      stats: { nerve: 4, armor: 12 },
    });
    const candidate = makeItem({
      slot: "chest",
      instanceId: "inst-2",
      stats: { nerve: 2, armor: 20 },
    });
    const diffs = compareItems(current, candidate);
    expect(diffs).toEqual({ nerve: -2, armor: 8 });
  });

  it("omits stats with zero difference", () => {
    const current = makeItem({
      slot: "head",
      stats: { perception: 3 },
    });
    const candidate = makeItem({
      slot: "head",
      instanceId: "inst-2",
      stats: { perception: 3, hackPower: 1 },
    });
    const diffs = compareItems(current, candidate);
    // perception diff is 0, should not appear
    expect(diffs).toEqual({ hackPower: 1 });
    expect(diffs).not.toHaveProperty("perception");
  });

  it("handles both items with empty stats", () => {
    const current = makeItem({ slot: "head", stats: {} });
    const candidate = makeItem({ slot: "head", instanceId: "inst-2", stats: {} });
    const diffs = compareItems(current, candidate);
    expect(diffs).toEqual({});
  });
});
