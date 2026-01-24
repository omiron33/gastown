import catalog from "./data/gear-catalog.json";

export type GearItem = {
  id: string;
  name: string;
  category: string;
  rarity: string;
  tier: number;
  effects: {
    stat: string;
    magnitude: number;
    tag: string;
  };
  loops: string[];
  vibe_implication: string;
  world_placement: {
    district_tag: string;
    spawn_bias: string;
    poi: string;
  };
  cost: {
    creds: number;
  };
};

export type GearSkill = {
  id: string;
  name: string;
  archetype: string;
  tier: number;
  cooldown: number;
  trace_impact: number;
  effects: {
    stat: string;
    magnitude: number;
  };
  loops: string[];
  vibe_implication: string;
  world_placement: {
    district_tag: string;
    poi: string;
  };
};

export type DeckProfile = {
  id: string;
  name: string;
  focus: string;
  palette: string;
  module_slots: number;
  program_slots: number;
  starting_items: string[];
  starting_skills: string[];
  vibe_implication: string;
  world_placement: {
    district_tag: string;
    poi: string;
  };
};

export type GearCatalog = {
  items: GearItem[];
  skills: GearSkill[];
  decks: DeckProfile[];
};

export const gearCatalog = catalog as GearCatalog;
