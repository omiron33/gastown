import { HudViewModel } from "./types";

export const hudMockViewModel = (): HudViewModel => {
  const totalXp = 1200;
  const toNext = 800;
  const progressRatio = totalXp / (totalXp + toNext);

  return {
    status: "ready",
    error: null,
    quest: {
      id: "quest-01",
      title: "Echoes in the Yard",
      sourceLabel: "Rook Vance",
      status: "active",
      objectiveHint: "Investigate the dead relay near Dock 7.",
      marker: {
        icon: "objective",
        label: "Dock 7 Relay",
        distanceMeters: 420,
        zoneLabel: "Latchpoint East"
      },
      risk: {
        tier: "medium",
        rewardMultiplier: 1.4,
        canEscalate: true
      },
      lastUpdated: new Date().toISOString()
    },
    trace: {
      current: 32,
      max: 100,
      delta: 4,
      tier: "warning",
      warning: {
        title: "ICE flare detected",
        detail: "Stay under 50 to avoid a lockout."
      },
      lockout: {
        active: false,
        reason: "unknown",
        until: null
      }
    },
    progression: {
      level: 2,
      xp: {
        total: totalXp,
        toNext,
        progressRatio
      },
      creds: 840
    },
    timestamp: new Date().toISOString()
  };
};
