import { applyDeck, toggleEquipItem, toggleEquipSkill } from "../gameplay/gear";
import { gearCatalog } from "../gameplay/gearCatalog";
import { createOnboardingQuest, advanceObjective } from "../gameplay/quests";
import { applyReward, rollRewardDrops } from "../gameplay/rewards";
import { useAppDispatch, useAppState } from "../state/store";
import { updatePlayerProgression } from "../tauri/client";
import { defaultProgression } from "../state/defaults";
import { ProgressionView } from "../state/types";


const HubScreen = () => {
  const appState = useAppState();
  const dispatch = useAppDispatch();
  const progression = appState.progression.stats ?? defaultProgression();
  const activeQuest = appState.quests.active[0] ?? null;
  const inventory = progression.inventory ?? [];
  const skills = progression.skills ?? [];
  const loadout = progression.loadout ?? {
    deckId: null,
    equippedItems: [],
    equippedSkills: [],
  };

  const handleStartQuest = () => {
    dispatch({ type: "QUESTS_SNAPSHOT", payload: [createOnboardingQuest()] });
  };

  const handleAdvanceQuest = () => {
    if (!activeQuest) {
      return;
    }
    dispatch({
      type: "QUESTS_SNAPSHOT",
      payload: [advanceObjective(activeQuest)],
    });
  };

  const handleGrantReward = () => {
    if (!activeQuest || activeQuest.status !== "success") {
      return;
    }
    const riskTier =
      activeQuest.riskTier === "unknown" ? "low" : activeQuest.riskTier;
    const drops = rollRewardDrops(riskTier);
    const updated = applyReward(progression, 120, 250, riskTier);
    dispatch({ type: "PROGRESSION_SNAPSHOT", payload: updated });
    dispatch({
      type: "WORLD_LOOT_SPAWN",
      payload: {
        id: `crate-${Date.now()}`,
        position: { x: -4, y: 0, z: 3 },
        items: drops.items ?? [],
        skills: drops.skills ?? [],
        source: "quest_reward",
        spawnedAt: new Date().toISOString(),
      },
    });
    dispatch({
      type: "EVENT_RECEIVED",
      payload: {
        name: "reward.granted",
        timestamp: new Date().toISOString(),
        payload: { quest_id: activeQuest.id, drops },
        source: "mock",
      },
    });
    dispatch({
      type: "EVENT_RECEIVED",
      payload: {
        name: "world.modifier.applied",
        timestamp: new Date().toISOString(),
        payload: { modifier: "signal_spike_boost" },
        source: "mock",
      },
    });
    updatePlayerProgression(updated.playerId, {
      xp_delta: updated.xpTotal - progression.xpTotal,
      creds_delta: updated.creds - progression.creds,
      stats: updated.stats,
      deck: updated.deck,
      quest_flags: updated.questFlags,
      inventory: updated.inventory,
      skills: updated.skills,
      loadout: updated.loadout,
    });
  };

  const handlePurchaseDeck = () => {
    const updated = {
      ...progression,
      deck: {
        ...progression.deck,
        streetdeckOwned: true,
        deckTier: 1,
        hud: {
          enabled: true,
          widgets: progression.deck.hud?.widgets ?? [],
          presets: progression.deck.hud?.presets ?? [],
        },
      },
    };
    dispatch({ type: "PROGRESSION_SNAPSHOT", payload: updated });
    updatePlayerProgression(updated.playerId, {
      deck: updated.deck,
    });
  };

  const handleSelectDeck = (deckId: string) => {
    const updated = applyDeck(progression, deckId);
    dispatch({ type: "PROGRESSION_SNAPSHOT", payload: updated });
    updatePlayerProgression(updated.playerId, {
      deck: updated.deck,
      inventory: updated.inventory,
      skills: updated.skills,
      loadout: updated.loadout,
    });
  };

  const handleToggleItem = (itemId: string) => {
    const updated = toggleEquipItem(progression, itemId);
    dispatch({ type: "PROGRESSION_SNAPSHOT", payload: updated });
    updatePlayerProgression(updated.playerId, {
      loadout: updated.loadout,
    });
  };

  const handleToggleSkill = (skillId: string) => {
    const updated = toggleEquipSkill(progression, skillId);
    dispatch({ type: "PROGRESSION_SNAPSHOT", payload: updated });
    updatePlayerProgression(updated.playerId, {
      loadout: updated.loadout,
    });
  };

  const handleSelectClass = (classArchetype: ProgressionView["classArchetype"]) => {
    const updated = {
      ...progression,
      classArchetype,
    };
    dispatch({
      type: "PROGRESSION_SNAPSHOT",
      payload: updated,
    });
    updatePlayerProgression(updated.playerId, {
      class_archetype: updated.classArchetype,
    });
  };

  return (
    <section className="screen screen--hub">
      <div className="screen__hero">
        <h1>Latchpoint Yard</h1>
        <p>
          Rook Vance tracks the yard feed while Dr. Lira keeps the clinic open.
          The mission board flickers with fresh contracts.
        </p>
      </div>
      <div className="screen__grid">
        <div className="screen-card">
          <h2>Mission Board</h2>
          <p>Rumor cards populate here. Select risk tier to lock rewards.</p>
          <div className="world-actions">
            <button type="button" onClick={handleStartQuest}>
              Start Onboarding Quest
            </button>
            <button type="button" onClick={handleAdvanceQuest}>
              Advance Objective
            </button>
            <button type="button" onClick={handleGrantReward}>
              Grant Reward
            </button>
          </div>
        </div>
        <div className="screen-card">
          <h2>Streetdeck Clinic</h2>
          <p>Install Streetdeck upgrades, then trigger class selection.</p>
          <div className="world-actions">
            <button type="button" onClick={handlePurchaseDeck}>
              Purchase Streetdeck
            </button>
            <button
              type="button"
              onClick={() => handleSelectClass("decker")}
              disabled={!progression.deck.streetdeckOwned}
            >
              Select Decker
            </button>
          </div>
        </div>
        <div className="screen-card">
          <h2>Vendor Stall</h2>
          <p>Buy signal filters, bribe contacts, and cash in favors.</p>
          <div className="world-actions">
            <button
              type="button"
              onClick={() => handleSelectClass("fixer")}
              disabled={!progression.deck.streetdeckOwned}
            >
              Select Fixer
            </button>
            <button
              type="button"
              onClick={() => handleSelectClass("architect")}
              disabled={!progression.deck.streetdeckOwned}
            >
              Select Architect
            </button>
          </div>
        </div>
        <div className="screen-card screen-card--loadout">
          <h2>Teal Loadout Dock</h2>
          <p>
            Six deck profiles drive the teal-grid vibe loops. Each loadout
            reflects real-world implications for how you pace live coding,
            test loops, and ship under pressure.
          </p>
          <div className="loadout-summary">
            <span>Catalog: {gearCatalog.items.length} items</span>
            <span>{gearCatalog.skills.length} skills</span>
            <span>{gearCatalog.decks.length} decks</span>
          </div>
          <div className="loadout-section">
            <h3>Deck Profiles</h3>
            <div className="world-actions">
              {gearCatalog.decks.map((deck) => (
                <button
                  key={deck.id}
                  type="button"
                  onClick={() => handleSelectDeck(deck.id)}
                  disabled={!progression.deck.streetdeckOwned}
                >
                  {deck.name}
                </button>
              ))}
            </div>
            <div className="loadout-grid">
              {gearCatalog.decks.map((deck) => (
                <div key={deck.id} className="loadout-card">
                  <div className="loadout-card__title">
                    {deck.name} · {deck.focus}
                  </div>
                  <div className="loadout-card__meta">
                    Slots {deck.module_slots}/{deck.program_slots} · Palette{" "}
                    {deck.palette}
                  </div>
                  <div className="loadout-card__meta">{deck.vibe_implication}</div>
                  <div className="loadout-card__meta">
                    Teal position: {deck.world_placement.poi}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="loadout-section">
            <h3>Equipped</h3>
            <div className="loadout-grid">
              <div className="loadout-card">
                <div className="loadout-card__title">Items</div>
                {loadout.equippedItems.length === 0 ? (
                  <div className="loadout-card__meta">None equipped</div>
                ) : (
                  loadout.equippedItems.map((itemId) => (
                    <div key={itemId} className="loadout-card__meta">
                      {gearCatalog.items.find((item) => item.id === itemId)?.name ??
                        itemId}
                    </div>
                  ))
                )}
              </div>
              <div className="loadout-card">
                <div className="loadout-card__title">Skills</div>
                {loadout.equippedSkills.length === 0 ? (
                  <div className="loadout-card__meta">None equipped</div>
                ) : (
                  loadout.equippedSkills.map((skillId) => (
                    <div key={skillId} className="loadout-card__meta">
                      {gearCatalog.skills.find((skill) => skill.id === skillId)
                        ?.name ?? skillId}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
          <div className="loadout-section">
            <h3>Inventory Modules</h3>
            <div className="loadout-grid">
              {inventory.length === 0 ? (
                <div className="loadout-card">
                  <div className="loadout-card__meta">No modules installed yet.</div>
                </div>
              ) : (
                inventory.map((itemId) => {
                  const item = gearCatalog.items.find(
                    (entry) => entry.id === itemId
                  );
                  if (!item) {
                    return (
                      <div key={itemId} className="loadout-card">
                        <div className="loadout-card__title">{itemId}</div>
                        <div className="loadout-card__meta">
                          Uncataloged module.
                        </div>
                      </div>
                    );
                  }
                  const isEquipped = loadout.equippedItems.includes(itemId);
                  return (
                    <div key={item.id} className="loadout-card">
                      <div className="loadout-card__title">
                        {item.name} · {item.category}
                      </div>
                      <div className="loadout-card__meta">
                        Tier {item.tier} · {item.rarity} · {item.effects.tag}
                      </div>
                      <div className="loadout-card__meta">
                        Loops: {item.loops.join(", ")}
                      </div>
                      <div className="loadout-card__meta">{item.vibe_implication}</div>
                      <div className="loadout-card__meta">
                        Teal position: {item.world_placement.poi}
                      </div>
                      <button
                        type="button"
                        className="loadout-card__button"
                        onClick={() => handleToggleItem(item.id)}
                      >
                        {isEquipped ? "Unequip" : "Equip"}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
          <div className="loadout-section">
            <h3>Skill Roster</h3>
            <div className="loadout-grid">
              {skills.length === 0 ? (
                <div className="loadout-card">
                  <div className="loadout-card__meta">No skills unlocked yet.</div>
                </div>
              ) : (
                skills.map((skillId) => {
                  const skill = gearCatalog.skills.find(
                    (entry) => entry.id === skillId
                  );
                  if (!skill) {
                    return (
                      <div key={skillId} className="loadout-card">
                        <div className="loadout-card__title">{skillId}</div>
                        <div className="loadout-card__meta">
                          Uncataloged skill.
                        </div>
                      </div>
                    );
                  }
                  const isEquipped = loadout.equippedSkills.includes(skillId);
                  return (
                    <div key={skill.id} className="loadout-card">
                      <div className="loadout-card__title">
                        {skill.name} · {skill.archetype}
                      </div>
                      <div className="loadout-card__meta">
                        Tier {skill.tier} · Cooldown {skill.cooldown} · Trace{" "}
                        {skill.trace_impact}
                      </div>
                      <div className="loadout-card__meta">
                        Loops: {skill.loops.join(", ")}
                      </div>
                      <div className="loadout-card__meta">
                        {skill.vibe_implication}
                      </div>
                      <div className="loadout-card__meta">
                        Teal position: {skill.world_placement.poi}
                      </div>
                      <button
                        type="button"
                        className="loadout-card__button"
                        onClick={() => handleToggleSkill(skill.id)}
                      >
                        {isEquipped ? "Unequip" : "Equip"}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HubScreen;
