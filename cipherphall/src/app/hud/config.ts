export type HudWidgetId = "core" | "quest" | "agent" | "world" | "danger";

export const HUD_WIDGETS: HudWidgetId[] = [
  "core",
  "quest",
  "agent",
  "world",
  "danger",
];

export const HUD_PRESETS: Record<string, HudWidgetId[]> = {
  ops_focus: ["core", "agent", "world"],
  quest_focus: ["core", "quest"],
  full_spectrum: ["core", "quest", "agent", "world", "danger"],
};

export const resolveUnlockedWidgets = (deckTier: number): HudWidgetId[] => {
  if (deckTier <= 0) {
    return [];
  }
  if (deckTier === 1) {
    return ["core"];
  }
  if (deckTier === 2) {
    return ["core", "quest"];
  }
  if (deckTier === 3) {
    return ["core", "quest", "agent", "world"];
  }
  if (deckTier === 4) {
    return ["core", "quest", "agent", "world", "danger"];
  }
  return ["core", "quest", "agent", "world", "danger"];
};

export const resolveEnabledWidgets = (
  deckTier: number,
  hudConfig?: { enabled?: boolean; widgets?: string[] }
): HudWidgetId[] => {
  if (!hudConfig) {
    return resolveUnlockedWidgets(deckTier);
  }
  if (!hudConfig.enabled) {
    return [];
  }
  const unlocked = resolveUnlockedWidgets(deckTier);
  if (deckTier >= 5 && hudConfig.widgets && hudConfig.widgets.length > 0) {
    return hudConfig.widgets.filter((widget): widget is HudWidgetId =>
      unlocked.includes(widget as HudWidgetId)
    );
  }
  return unlocked;
};
