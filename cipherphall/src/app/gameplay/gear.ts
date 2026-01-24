import { gearCatalog } from "./gearCatalog";
import { ProgressionView } from "../state/types";

export type Loadout = {
  deckId: string | null;
  equippedItems: string[];
  equippedSkills: string[];
};

export const defaultLoadout = (): Loadout => ({
  deckId: null,
  equippedItems: [],
  equippedSkills: [],
});

export const applyDeck = (progression: ProgressionView, deckId: string) => {
  const deck = gearCatalog.decks.find((entry) => entry.id === deckId);
  if (!deck) {
    return progression;
  }

  return {
    ...progression,
    deck: {
      ...progression.deck,
      deckTier: Math.max(progression.deck.deckTier, 1),
      moduleSlots: deck.module_slots,
      programSlots: deck.program_slots,
    },
    inventory: Array.from(new Set([...(progression.inventory ?? []), ...deck.starting_items])),
    skills: Array.from(new Set([...(progression.skills ?? []), ...deck.starting_skills])),
    loadout: {
      deckId: deck.id,
      equippedItems: deck.starting_items.slice(0, deck.module_slots),
      equippedSkills: deck.starting_skills.slice(0, 2),
    },
  };
};

export const toggleEquipItem = (
  progression: ProgressionView,
  itemId: string
) => {
  const loadout = progression.loadout ?? defaultLoadout();
  const equipped = new Set(loadout.equippedItems);
  if (equipped.has(itemId)) {
    equipped.delete(itemId);
  } else {
    equipped.add(itemId);
  }

  return {
    ...progression,
    loadout: {
      ...loadout,
      equippedItems: Array.from(equipped).slice(0, progression.deck.moduleSlots),
    },
  };
};

export const toggleEquipSkill = (
  progression: ProgressionView,
  skillId: string
) => {
  const loadout = progression.loadout ?? defaultLoadout();
  const equipped = new Set(loadout.equippedSkills);
  if (equipped.has(skillId)) {
    equipped.delete(skillId);
  } else {
    equipped.add(skillId);
  }

  return {
    ...progression,
    loadout: {
      ...loadout,
      equippedSkills: Array.from(equipped).slice(
        0,
        Math.max(progression.deck.programSlots, 1)
      ),
    },
  };
};
