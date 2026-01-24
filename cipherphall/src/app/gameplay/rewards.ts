import { ProgressionView } from "../state/types";
import { RiskTier } from "./quests";
import { gearCatalog } from "./gearCatalog";

const riskMultipliers: Record<RiskTier, number> = {
  low: 1,
  medium: 1.3,
  high: 1.6,
};

export const applyReward = (
  progression: ProgressionView,
  baseXp: number,
  baseCreds: number,
  riskTier: RiskTier,
  drops?: { items?: string[]; skills?: string[] }
): ProgressionView => {
  const multiplier = riskMultipliers[riskTier] ?? 1;
  const xpDelta = Math.round(baseXp * multiplier);
  const credsDelta = Math.round(baseCreds * multiplier);
  const nextXp = progression.xpTotal + xpDelta;
  const nextItems = drops?.items ?? [];
  const nextSkills = drops?.skills ?? [];

  return {
    ...progression,
    xpTotal: nextXp,
    xpToNext: Math.max(1000 - nextXp, 0),
    creds: progression.creds + credsDelta,
    inventory: Array.from(
      new Set([...(progression.inventory ?? []), ...nextItems])
    ),
    skills: Array.from(
      new Set([...(progression.skills ?? []), ...nextSkills])
    ),
  };
};

const tierBands: Record<RiskTier, { min: number; max: number }> = {
  low: { min: 1, max: 2 },
  medium: { min: 2, max: 3 },
  high: { min: 3, max: 4 },
};

const pickRandom = <T,>(items: T[], count: number): T[] => {
  if (items.length === 0) {
    return [];
  }
  const pool = [...items];
  const picked: T[] = [];
  while (pool.length > 0 && picked.length < count) {
    const index = Math.floor(Math.random() * pool.length);
    picked.push(pool.splice(index, 1)[0]);
  }
  return picked;
};

export const rollRewardDrops = (riskTier: RiskTier) => {
  const band = tierBands[riskTier] ?? tierBands.low;
  const itemPool = gearCatalog.items.filter(
    (item) => item.tier >= band.min && item.tier <= band.max
  );
  const skillPool = gearCatalog.skills.filter(
    (skill) => skill.tier >= band.min && skill.tier <= band.max
  );

  return {
    items: pickRandom(itemPool, 1).map((item) => item.id),
    skills: pickRandom(skillPool, 1).map((skill) => skill.id),
  };
};
