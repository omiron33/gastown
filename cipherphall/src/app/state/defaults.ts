import { ProgressionView } from "./types";

export const defaultProgression = (): ProgressionView => ({
  playerId: "player-01",
  handle: "Rook",
  level: 1,
  xpTotal: 0,
  xpToNext: 1000,
  creds: 120,
  classArchetype: "none",
  stats: {
    perception: 2,
    control: 2,
    flow: 2,
    nerve: 2,
    reputation: 1,
  },
  deck: {
    streetdeckOwned: true,
    deckTier: 0,
    moduleSlots: 1,
    programSlots: 1,
    hud: {
      enabled: false,
      widgets: [],
      presets: [],
    },
    worldState: {
      position: { x: 0, y: 0.6, z: 0 },
      mode: "world",
      lastPoi: null,
    },
  },
  inventory: [],
  skills: [],
  loadout: {
    deckId: null,
    equippedItems: [],
    equippedSkills: [],
  },
  questFlags: {
    walkthrough_started: true,
  },
  lastHubLocation: "Latchpoint Yard",
  concierge: {
    activePersonaId: "uprising-rebel", // Default: Kira from Uprising
    briefingStyle: "conversational",
  },
});
