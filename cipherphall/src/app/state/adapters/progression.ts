import { PlayerProgression } from "../../tauri/types";
import {
  getArray,
  getNumber,
  getRecord,
  getString,
  scrubPromptKeys,
} from "./common";
import { ProgressionView } from "../types";

const xpTable = [
  { level: 1, total: 0 },
  { level: 2, total: 100 },
  { level: 3, total: 250 },
  { level: 4, total: 450 },
  { level: 5, total: 700 },
  { level: 6, total: 1000 },
];

const baselineStats = {
  perception: 1,
  control: 1,
  flow: 1,
  nerve: 1,
  reputation: 0,
};

const resolveLevelFromXp = (xpTotal: number): number => {
  let level = 1;
  xpTable.forEach((entry) => {
    if (xpTotal >= entry.total) {
      level = entry.level;
    }
  });
  return level;
};

const resolveXpToNext = (xpTotal: number): number => {
  const next = xpTable.find((entry) => entry.total > xpTotal);
  if (!next) {
    return 0;
  }
  return Math.max(next.total - xpTotal, 0);
};

const toStringArray = (value: unknown): string[] =>
  getArray(value).filter((entry): entry is string => typeof entry === "string");

export const normalizeProgression = (
  progression: PlayerProgression
): ProgressionView => {
  const cleaned = scrubPromptKeys(progression);
  const record = getRecord(cleaned) ?? {};

  const xpTotal = getNumber(
    record.xp_total ?? record.xpTotal ?? record.xp,
    0
  );
  const level = getNumber(record.level, resolveLevelFromXp(xpTotal));
  const xpToNext = resolveXpToNext(xpTotal);

  const statsRecord = getRecord(record.stats) ?? {};
  const deckRecord = getRecord(record.deck) ?? {};
  const hudRecord = getRecord(deckRecord.hud) ?? null;
  const worldStateRecord =
    getRecord(deckRecord.world_state ?? deckRecord.worldState) ?? null;
  const worldPositionRecord = getRecord(
    worldStateRecord?.position ?? worldStateRecord?.pos
  );
  const questFlagsRecord =
    getRecord(record.quest_flags ?? record.questFlags) ?? {};
  const loadoutRecord =
    getRecord(record.loadout ?? record.loadout_payload) ?? {};

  const hud =
    hudRecord && Object.keys(hudRecord).length > 0
      ? {
          enabled: Boolean(hudRecord.enabled),
          widgets: toStringArray(hudRecord.widgets),
          presets: toStringArray(hudRecord.presets),
        }
      : undefined;

  const worldState =
    worldStateRecord && worldPositionRecord
      ? {
          position: {
            x: getNumber(worldPositionRecord.x, 0),
            y: getNumber(worldPositionRecord.y, 0),
            z: getNumber(worldPositionRecord.z, 0),
          },
          mode:
            (getString(worldStateRecord.mode, "world") as
              | "world"
              | "terminal") ?? "world",
          lastPoi: getString(worldStateRecord.lastPoi ?? worldStateRecord.last_poi) ?? null,
        }
      : undefined;

  return {
    playerId: getString(record.player_id, "unknown") ?? "unknown",
    handle: getString(record.handle, "Rook") ?? "Rook",
    level,
    xpTotal,
    xpToNext,
    creds: getNumber(record.creds ?? record.credits, 0),
    classArchetype: (getString(
      record.class_archetype ?? record.classArchetype,
      "none"
    ) ?? "none") as ProgressionView["classArchetype"],
    stats: {
      perception: getNumber(statsRecord.perception, baselineStats.perception),
      control: getNumber(statsRecord.control, baselineStats.control),
      flow: getNumber(statsRecord.flow, baselineStats.flow),
      nerve: getNumber(statsRecord.nerve, baselineStats.nerve),
      reputation: getNumber(
        statsRecord.reputation,
        baselineStats.reputation
      ),
    },
    deck: {
      streetdeckOwned: Boolean(
        deckRecord.streetdeck_owned ?? deckRecord.streetdeckOwned
      ),
      deckTier: getNumber(deckRecord.deck_tier ?? deckRecord.deckTier, 0),
      moduleSlots: getNumber(
        deckRecord.module_slots ?? deckRecord.moduleSlots,
        0
      ),
      programSlots: getNumber(
        deckRecord.program_slots ?? deckRecord.programSlots,
        0
      ),
      hud,
      worldState,
    },
    inventory: toStringArray(record.inventory),
    skills: toStringArray(record.skills),
    loadout: {
      deckId:
        getString(loadoutRecord.deck_id ?? loadoutRecord.deckId) ?? null,
      equippedItems: toStringArray(
        loadoutRecord.equipped_items ?? loadoutRecord.equippedItems
      ),
      equippedSkills: toStringArray(
        loadoutRecord.equipped_skills ?? loadoutRecord.equippedSkills
      ),
    },
    questFlags: Object.fromEntries(
      Object.entries(questFlagsRecord).map(([key, value]) => [
        key,
        Boolean(value),
      ])
    ),
    lastHubLocation:
      getString(record.last_hub_location) ??
      getString(record.lastHubLocation),
  };
};
