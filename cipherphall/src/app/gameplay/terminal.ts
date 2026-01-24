import { Dispatch } from "react";
import { gearCatalog } from "./gearCatalog";
import { applyDeck, toggleEquipItem, toggleEquipSkill } from "./gear";
import { applyReward, rollRewardDrops } from "./rewards";
import { advanceObjective, RiskTier } from "./quests";
import { questRegistry, createQuestInstance } from "../quests";
import { HUD_PRESETS, HUD_WIDGETS, resolveUnlockedWidgets } from "../hud/config";
import { AppAction } from "../state/store";
import { AppState, LootCrateView, ProgressionView, QuestView } from "../state/types";
import {
  buildLayout,
  cancelAgentRun,
  saveWorldSnapshot,
  scanRepos,
  startAgentRun,
  updatePlayerProgression,
  // Gastown job dispatch
  getWorkQueue,
  getWorkUnit,
  cancelWork,
  retryWork,
  getQueueStats,
} from "../tauri/client";
import { queueConciergeVibe, queueConciergeAgentRun } from "../../lib/persona";
import { RepoInfo, SaveWorldSnapshotInput, WorldLayoutResult } from "../tauri/types";
import { TerminalAppId } from "../world/poi";

export type TerminalLine = {
  type: "system" | "prompt" | "response" | "error";
  text: string;
};

export type TerminalContext = {
  terminalApp: TerminalAppId;
  appState: AppState;
  progression: ProgressionView;
  activeQuest: QuestView | null;
  dispatch: Dispatch<AppAction>;
  repoRoot: string;
  setRepoRoot: (value: string) => void;
  lastScan: {
    scanId: string | null;
    repos: RepoInfo[];
    layout: WorldLayoutResult | null;
  };
  setLastScan: (value: TerminalContext["lastScan"]) => void;
};

export type TerminalCommandResult = {
  lines: TerminalLine[];
};

const baseHelp = [
  "help :: show available commands",
  "exit :: return to the yard",
];

const formatList = (label: string, entries: string[]) => {
  if (entries.length === 0) {
    return [`${label}: none`];
  }
  return [`${label}:`, ...entries.map((entry) => `- ${entry}`)];
};

const respond = (text: string, type: TerminalLine["type"] = "response"): TerminalLine => ({
  type,
  text,
});

const toId = (value: string) => value.trim().toLowerCase();

const withPrompt = (input: string, lines: TerminalLine[]) => [
  { type: "prompt", text: `$ ${input}` } as TerminalLine,
  ...lines,
];

const persistProgression = async (
  ctx: TerminalContext,
  next: ProgressionView,
  patch: Parameters<typeof updatePlayerProgression>[1]
) => {
  ctx.dispatch({ type: "PROGRESSION_SNAPSHOT", payload: next });
  await updatePlayerProgression(next.playerId, patch);
};

const spawnLootCrate = (
  ctx: TerminalContext,
  crate: LootCrateView,
  eventName: string
) => {
  ctx.dispatch({ type: "WORLD_LOOT_SPAWN", payload: crate });
  ctx.dispatch({
    type: "EVENT_RECEIVED",
    payload: {
      name: eventName,
      timestamp: new Date().toISOString(),
      payload: { crate_id: crate.id, items: crate.items, skills: crate.skills },
      source: "mock",
    },
  });
};

const handleMissionBoard = async (
  input: string,
  ctx: TerminalContext
): Promise<TerminalCommandResult> => {
  const tokens = input.split(/\s+/);
  const verb = tokens[0] ?? "";
  const sub = tokens[1] ?? "";
  const args = tokens.slice(2);

  if (verb === "help") {
    return {
      lines: [
        respond("mission_board :: commands"),
        ...baseHelp.map((line) => respond(line, "system")),
        respond("missions"),
        respond("mission accept <slug>"),
        respond("mission advance"),
        respond("mission claim"),
        respond("risk set low|medium|high"),
      ],
    };
  }

  if (verb === "missions") {
    const active = ctx.appState.quests.active;
    const offered = ctx.appState.quests.offered;

    // Get available quests from the registry
    let availableTemplates: string[] = [];
    try {
      await questRegistry.initialize();
      const available = await questRegistry.getAvailableQuests(
        ctx.progression.questFlags ?? {},
        [], // completed quest slugs - would need to track these
        ctx.progression.inventory ?? [],
        ctx.progression.level ?? 1
      );
      // Filter out already active quests
      const activeSlugs = active.map((q) => q.templateId);
      availableTemplates = available
        .filter((t) => !activeSlugs.includes(t.id))
        .map((t) => `${t.slug} :: ${t.title} [${t.category}]`);
    } catch {
      // Registry not loaded - fall back to hardcoded hint
    }

    if (active.length === 0 && offered.length === 0 && availableTemplates.length === 0) {
      return {
        lines: [
          respond("no missions on the board"),
          respond("tip :: run `mission accept onboard-clear-daemon` to boot", "system"),
        ],
      };
    }
    const lines = [
      ...formatList(
        "active",
        active.map((quest) => `${quest.id} :: ${quest.title} (${quest.status})`)
      ),
      ...formatList(
        "offered",
        offered.map((quest) => `${quest.id} :: ${quest.title} (${quest.status})`)
      ),
      ...formatList("available", availableTemplates),
    ];
    return { lines: lines.map((line) => respond(line)) };
  }

  if (verb === "mission") {
    if (sub === "accept") {
      const slug = args[0] ? toId(args[0]) : "onboard-clear-daemon";

      // Look up template from registry
      await questRegistry.initialize();
      const template = questRegistry.getTemplate(slug);
      if (!template) {
        return { lines: [respond(`not found :: ${slug}`, "error")] };
      }

      // Get current risk tier (default to medium)
      const riskTier: RiskTier = "medium";

      // Create quest instance from template
      const quest = createQuestInstance(template, riskTier);
      ctx.dispatch({ type: "QUESTS_SNAPSHOT", payload: [quest] });

      // Set quest flags based on template
      const flagUpdates: Record<string, boolean> = {
        ...ctx.progression.questFlags,
      };
      if (template.category === "onboarding") {
        flagUpdates.walkthrough_started = true;
      }

      const next = {
        ...ctx.progression,
        questFlags: flagUpdates,
      };
      await persistProgression(ctx, next, { quest_flags: next.questFlags });

      // Get contextual hint from dialogue if available
      const hint = template.dialogue?.quest_start?.[0]?.lines?.[0] ??
        (template.category === "onboarding" ? "head to the clinic to buy your Streetdeck" : "check objectives");

      return {
        lines: [
          respond(`mission accepted :: ${quest.title}`),
          respond(hint, "system"),
        ],
      };
    }
    if (sub === "advance") {
      if (!ctx.activeQuest) {
        return { lines: [respond("no active mission", "error")] };
      }
      const updated = advanceObjective(ctx.activeQuest);
      ctx.dispatch({ type: "QUESTS_SNAPSHOT", payload: [updated] });
      return {
        lines: [
          respond(`objective updated :: ${updated.title}`),
          respond(
            updated.status === "success"
              ? "mission ready to claim"
              : "keep pushing :: objective in progress",
            "system"
          ),
        ],
      };
    }
    if (sub === "claim") {
      if (!ctx.activeQuest || ctx.activeQuest.status !== "success") {
        return { lines: [respond("mission not complete", "error")] };
      }
      const risk =
        ctx.activeQuest.riskTier === "unknown"
          ? "low"
          : (ctx.activeQuest.riskTier ?? "low");
      const drops = rollRewardDrops(risk);
      const updated = applyReward(ctx.progression, 120, 250, risk);
      await persistProgression(ctx, updated, {
        xp_delta: updated.xpTotal - ctx.progression.xpTotal,
        creds_delta: updated.creds - ctx.progression.creds,
        stats: updated.stats,
        deck: updated.deck,
        quest_flags: updated.questFlags,
        inventory: updated.inventory,
        skills: updated.skills,
        loadout: updated.loadout,
      });

      const crate: LootCrateView = {
        id: `crate-${Date.now()}`,
        position: { x: -4, y: 0, z: 3 },
        items: drops.items ?? [],
        skills: drops.skills ?? [],
        source: "quest_reward",
        spawnedAt: new Date().toISOString(),
      };
      spawnLootCrate(ctx, crate, "reward.granted");
      ctx.dispatch({
        type: "EVENT_RECEIVED",
        payload: {
          name: "world.modifier.applied",
          timestamp: new Date().toISOString(),
          payload: { modifier: "signal_spike_boost" },
          source: "mock",
        },
      });
      return {
        lines: [
          respond("reward routed to physical crate"),
          respond(`xp +${updated.xpTotal - ctx.progression.xpTotal}`),
          respond(`creds +${updated.creds - ctx.progression.creds}`),
        ],
      };
    }
  }

  if (verb === "risk" && sub === "set") {
    const tier = args[0] ?? "low";
    if (!["low", "medium", "high"].includes(tier)) {
      return { lines: [respond("unknown tier :: low|medium|high", "error")] };
    }
    return {
      lines: [respond(`risk tier set :: ${tier}`)],
    };
  }

  return { lines: [respond("unknown command :: type help", "error")] };
};

const handleClinic = async (
  input: string,
  ctx: TerminalContext
): Promise<TerminalCommandResult> => {
  const tokens = input.split(/\s+/);
  const verb = tokens[0] ?? "";
  const sub = tokens[1] ?? "";
  const args = tokens.slice(2);

  if (verb === "help") {
    return {
      lines: [
        respond("clinic :: commands"),
        ...baseHelp.map((line) => respond(line, "system")),
        respond("streetdeck list"),
        respond("streetdeck buy <tier>"),
        respond("streetdeck status"),
        respond("class set decker|fixer|architect"),
      ],
    };
  }

  const streetdeckCatalog = [
    { tier: 1, name: "Scrapline", cost: 0, note: "starter-grade, unstable" },
    { tier: 2, name: "Patchbay", cost: 180, note: "barebones stability" },
    { tier: 3, name: "Switchback", cost: 520, note: "field-ready" },
    { tier: 4, name: "Neonsurge", cost: 1400, note: "ops-tier" },
    { tier: 5, name: "Ghostgrid", cost: 3200, note: "elite signal kit" },
    { tier: 6, name: "Blackice", cost: 12000, note: "prohibitive" },
  ];

  if (verb === "streetdeck" && sub === "status") {
    const tier = ctx.progression.deck.deckTier;
    return {
      lines: [
        respond(
          ctx.progression.deck.streetdeckOwned
            ? `streetdeck online :: tier ${tier}`
            : "starter streetdeck available :: cost 0 creds"
        ),
        respond(
          ctx.progression.deck.streetdeckOwned
            ? `upgrade path :: tier ${Math.min(tier + 1, 6)} available`
            : "upgrade path :: purchase tier 1 to unlock"
        ),
      ],
    };
  }

  if (verb === "streetdeck" && sub === "list") {
    return {
      lines: streetdeckCatalog.map((entry) =>
        respond(`tier ${entry.tier} :: ${entry.name} :: ${entry.cost} creds :: ${entry.note}`)
      ),
    };
  }

  if (verb === "streetdeck" && sub === "buy") {
    const desiredTier = Number(args[0] ?? 1);
    if (!Number.isFinite(desiredTier) || desiredTier < 1 || desiredTier > 6) {
      return { lines: [respond("invalid tier :: choose 1-6", "error")] };
    }
    const currentTier = ctx.progression.deck.deckTier;
    if (ctx.progression.deck.streetdeckOwned && desiredTier <= currentTier) {
      return { lines: [respond("streetdeck already installed or higher", "error")] };
    }
    const target = streetdeckCatalog.find((entry) => entry.tier === desiredTier);
    if (!target) {
      return { lines: [respond("unknown tier", "error")] };
    }
    const cost = target.cost;
    if (ctx.progression.creds < cost) {
      return {
        lines: [respond(`insufficient creds :: ${cost} required`, "error")],
      };
    }
    const next = {
      ...ctx.progression,
      creds: ctx.progression.creds - cost,
      deck: {
        ...ctx.progression.deck,
        streetdeckOwned: true,
        deckTier: Math.max(ctx.progression.deck.deckTier, desiredTier),
        hud: {
          enabled: true,
          widgets: ctx.progression.deck.hud?.widgets ?? [],
          presets: ctx.progression.deck.hud?.presets ?? [],
        },
      },
    };
    await persistProgression(ctx, next, {
      creds_delta: next.creds - ctx.progression.creds,
      deck: next.deck,
    });
    return {
      lines: [
        respond(`streetdeck installed :: ${target.name}`),
        respond(`performance tier :: ${desiredTier}`),
        respond(`creds -${cost}`),
      ],
    };
  }

  if (verb === "class" && sub === "set") {
    if (!ctx.progression.deck.streetdeckOwned) {
      return {
        lines: [respond("access denied :: buy Streetdeck first", "error")],
      };
    }
    const archetype = args[0];
    if (!archetype || !["decker", "fixer", "architect"].includes(archetype)) {
      return {
        lines: [respond("unknown class :: decker|fixer|architect", "error")],
      };
    }
    const next = { ...ctx.progression, classArchetype: archetype as ProgressionView["classArchetype"] };
    await persistProgression(ctx, next, {
      class_archetype: next.classArchetype,
      deck: next.deck,
      stats: next.stats,
    });
    return {
      lines: [respond(`class locked :: ${archetype}`)],
    };
  }

  return { lines: [respond("unknown command :: type help", "error")] };
};

const handleVendor = async (
  input: string,
  ctx: TerminalContext
): Promise<TerminalCommandResult> => {
  const tokens = input.split(/\s+/);
  const verb = tokens[0] ?? "";
  const args = tokens.slice(1);

  if (verb === "help") {
    return {
      lines: [
        respond("vendor :: commands"),
        ...baseHelp.map((line) => respond(line, "system")),
        respond("shop"),
        respond("buy <item_id>"),
        respond("sell <item_id>"),
        respond("balance"),
      ],
    };
  }

  if (verb === "balance") {
    return { lines: [respond(`creds :: ${ctx.progression.creds}`)] };
  }

  if (verb === "shop") {
    const offers = gearCatalog.items.slice(0, 8).map((item) => {
      return `${item.id} :: ${item.name} (tier ${item.tier}) :: ${item.cost.creds} creds`;
    });
    return { lines: offers.map((line) => respond(line)) };
  }

  if (verb === "buy") {
    const itemId = args[0];
    if (!itemId) {
      return { lines: [respond("missing item id", "error")] };
    }
    const item = gearCatalog.items.find((entry) => entry.id === itemId);
    if (!item) {
      return { lines: [respond(`not found :: ${itemId}`, "error")] };
    }
    if (ctx.progression.creds < item.cost.creds) {
      return {
        lines: [respond(`insufficient creds :: ${item.cost.creds} required`, "error")],
      };
    }
    const next = {
      ...ctx.progression,
      creds: ctx.progression.creds - item.cost.creds,
    };
    await persistProgression(ctx, next, {
      creds_delta: next.creds - ctx.progression.creds,
    });
    const crate: LootCrateView = {
      id: `crate-${Date.now()}`,
      position: { x: 0, y: 0, z: 5 },
      items: [item.id],
      skills: [],
      source: "vendor_purchase",
      spawnedAt: new Date().toISOString(),
    };
    spawnLootCrate(ctx, crate, "vendor.purchase.completed");
    return {
      lines: [
        respond(`purchase routed :: ${item.name}`),
        respond("crate spawned at vendor stall"),
      ],
    };
  }

  if (verb === "sell") {
    const itemId = args[0];
    if (!itemId) {
      return { lines: [respond("missing item id", "error")] };
    }
    if (!ctx.progression.inventory.includes(itemId)) {
      return { lines: [respond("item not in inventory", "error")] };
    }
    const item = gearCatalog.items.find((entry) => entry.id === itemId);
    const payout = item ? Math.floor(item.cost.creds * 0.6) : 40;
    const nextInventory = ctx.progression.inventory.filter((id) => id !== itemId);
    const nextLoadout = {
      ...ctx.progression.loadout,
      equippedItems: ctx.progression.loadout.equippedItems.filter((id) => id !== itemId),
    };
    const next = {
      ...ctx.progression,
      creds: ctx.progression.creds + payout,
      inventory: nextInventory,
      loadout: nextLoadout,
    };
    await persistProgression(ctx, next, {
      creds_delta: next.creds - ctx.progression.creds,
      inventory: next.inventory,
      loadout: next.loadout,
    });
    return {
      lines: [
        respond(`sold :: ${itemId}`),
        respond(`creds +${payout}`),
      ],
    };
  }

  return { lines: [respond("unknown command :: type help", "error")] };
};

const handleLoadout = async (
  input: string,
  ctx: TerminalContext
): Promise<TerminalCommandResult> => {
  const tokens = input.split(/\s+/);
  const verb = tokens[0] ?? "";
  const sub = tokens[1] ?? "";
  const args = tokens.slice(2);

  if (verb === "help") {
    return {
      lines: [
        respond("loadout :: commands"),
        ...baseHelp.map((line) => respond(line, "system")),
        respond("decks"),
        respond("deck select <deck_id>"),
        respond("inventory"),
        respond("skills"),
        respond("equip item <item_id>"),
        respond("equip skill <skill_id>"),
        respond("unequip item <item_id>"),
        respond("unequip skill <skill_id>"),
      ],
    };
  }

  if (verb === "decks") {
    const lines = gearCatalog.decks.map(
      (deck) =>
        `${deck.id} :: ${deck.name} (${deck.focus}) :: slots ${deck.module_slots}/${deck.program_slots}`
    );
    return { lines: lines.map((line) => respond(line)) };
  }

  if (verb === "deck" && sub === "select") {
    const deckId = args[0];
    if (!deckId) {
      return { lines: [respond("missing deck id", "error")] };
    }
    if (!ctx.progression.deck.streetdeckOwned) {
      return {
        lines: [respond("access denied :: buy Streetdeck first", "error")],
      };
    }
    const next = applyDeck(ctx.progression, deckId);
    await persistProgression(ctx, next, {
      deck: next.deck,
      inventory: next.inventory,
      skills: next.skills,
      loadout: next.loadout,
    });
    return { lines: [respond(`deck loaded :: ${deckId}`)] };
  }

  if (verb === "inventory") {
    return {
      lines: formatList(
        "inventory",
        ctx.progression.inventory.map((item) => item)
      ).map((line) => respond(line)),
    };
  }

  if (verb === "skills") {
    return {
      lines: formatList(
        "skills",
        ctx.progression.skills.map((skill) => skill)
      ).map((line) => respond(line)),
    };
  }

  if (verb === "equip") {
    const kind = sub;
    const id = args[0];
    if (!id) {
      return { lines: [respond("missing id", "error")] };
    }
    if (kind === "item") {
      if (!ctx.progression.inventory.includes(id)) {
        return { lines: [respond("item not in inventory", "error")] };
      }
      const next = toggleEquipItem(ctx.progression, id);
      await persistProgression(ctx, next, { loadout: next.loadout });
      return { lines: [respond(`item equipped :: ${id}`)] };
    }
    if (kind === "skill") {
      if (!ctx.progression.skills.includes(id)) {
        return { lines: [respond("skill not learned", "error")] };
      }
      const next = toggleEquipSkill(ctx.progression, id);
      await persistProgression(ctx, next, { loadout: next.loadout });
      return { lines: [respond(`skill equipped :: ${id}`)] };
    }
  }

  if (verb === "unequip") {
    const kind = sub;
    const id = args[0];
    if (!id) {
      return { lines: [respond("missing id", "error")] };
    }
    if (kind === "item") {
      if (!ctx.progression.loadout.equippedItems.includes(id)) {
        return { lines: [respond("item not equipped", "error")] };
      }
      const next = toggleEquipItem(ctx.progression, id);
      await persistProgression(ctx, next, { loadout: next.loadout });
      return { lines: [respond(`item removed :: ${id}`)] };
    }
    if (kind === "skill") {
      if (!ctx.progression.loadout.equippedSkills.includes(id)) {
        return { lines: [respond("skill not equipped", "error")] };
      }
      const next = toggleEquipSkill(ctx.progression, id);
      await persistProgression(ctx, next, { loadout: next.loadout });
      return { lines: [respond(`skill removed :: ${id}`)] };
    }
  }

  return { lines: [respond("unknown command :: type help", "error")] };
};

const handleAgentOps = async (
  input: string,
  ctx: TerminalContext
): Promise<TerminalCommandResult> => {
  const tokens = input.split(/\s+/);
  const verb = tokens[0] ?? "";
  const sub = tokens[1] ?? "";
  const args = tokens.slice(2);

  if (!ctx.progression.deck.streetdeckOwned) {
    return { lines: [respond("access denied :: buy Streetdeck first", "error")] };
  }

  if (verb === "help") {
    return {
      lines: [
        respond("agent_ops :: commands"),
        ...baseHelp.map((line) => respond(line, "system")),
        respond("--- job queue (gastown) ---", "system"),
        respond("job queue <prompt>    :: dispatch vibe coding job"),
        respond("job list              :: show job queue"),
        respond("job status <id>       :: show job details"),
        respond("job cancel <id>       :: cancel queued/running job"),
        respond("job retry <id>        :: retry failed job"),
        respond("job stats             :: show queue statistics"),
        respond("--- legacy runs ---", "system"),
        respond("runs"),
        respond("run start"),
        respond("run start --repo <path>"),
        respond("run cancel <run_id>"),
        respond("run tail"),
      ],
    };
  }

  // === GASTOWN JOB DISPATCH ===

  if (verb === "job" && sub === "queue") {
    const prompt = args.join(" ");
    if (!prompt) {
      return { lines: [respond("missing prompt :: job queue <your task description>", "error")] };
    }
    const result = await queueConciergeVibe({
      prompt,
      provider: null,
      repo_path: ctx.repoRoot || null,
    });
    if (result.ok && result.data) {
      ctx.dispatch({
        type: "EVENT_RECEIVED",
        payload: {
          name: "gastown.job.queued",
          timestamp: new Date().toISOString(),
          payload: {
            job_id: result.data.id,
            status: result.data.status,
            prompt: prompt.slice(0, 50),
          },
          source: "tauri",
        },
      });
      return {
        lines: [
          respond(`job queued :: ${result.data.id.slice(0, 8)}`),
          respond(`status :: ${result.data.status}`),
          respond(`prompt :: ${prompt.slice(0, 60)}${prompt.length > 60 ? "..." : ""}`),
        ],
      };
    }
    return { lines: [respond(`job queue failed :: ${result.error?.message ?? "unknown error"}`, "error")] };
  }

  if (verb === "job" && sub === "list") {
    const result = await getWorkQueue();
    if (result.ok && result.data) {
      const jobs = result.data.slice(0, 10);
      if (jobs.length === 0) {
        return { lines: [respond("job board empty :: no contracts posted")] };
      }
      const lines = jobs.map((job) => {
        const statusIcon = job.status === "running" ? "▶" :
                          job.status === "done" ? "✓" :
                          job.status === "failed" ? "✗" :
                          job.status === "queued" ? "◌" : "◐";
        const progress = job.checkpoint_progress ? ` (${Math.round(job.checkpoint_progress * 100)}%)` : "";
        return respond(`${statusIcon} ${job.id.slice(0, 8)} :: ${job.status}${progress} :: ${job.provider}`);
      });
      return { lines };
    }
    return { lines: [respond("failed to fetch job queue", "error")] };
  }

  if (verb === "job" && sub === "status") {
    const jobId = args[0];
    if (!jobId) {
      return { lines: [respond("missing job id", "error")] };
    }
    const result = await getWorkUnit(jobId);
    if (result.ok && result.data) {
      const job = result.data;
      return {
        lines: [
          respond(`job :: ${job.id}`),
          respond(`status :: ${job.status}`),
          respond(`provider :: ${job.provider}`),
          respond(`type :: ${job.work_type}`),
          job.prompt ? respond(`prompt :: ${job.prompt.slice(0, 80)}${job.prompt.length > 80 ? "..." : ""}`) : null,
          job.checkpoint_progress ? respond(`progress :: ${Math.round(job.checkpoint_progress * 100)}%`) : null,
          job.error ? respond(`error :: ${job.error}`, "error") : null,
        ].filter(Boolean) as TerminalLine[],
      };
    }
    return { lines: [respond(`job not found :: ${jobId}`, "error")] };
  }

  if (verb === "job" && sub === "cancel") {
    const jobId = args[0];
    if (!jobId) {
      return { lines: [respond("missing job id", "error")] };
    }
    const result = await cancelWork(jobId);
    if (result.ok) {
      ctx.dispatch({
        type: "EVENT_RECEIVED",
        payload: {
          name: "gastown.job.cancelled",
          timestamp: new Date().toISOString(),
          payload: { job_id: jobId },
          source: "tauri",
        },
      });
      return { lines: [respond(`job cancelled :: ${jobId.slice(0, 8)}`)] };
    }
    return { lines: [respond(`cancel failed :: ${result.error?.message ?? "unknown error"}`, "error")] };
  }

  if (verb === "job" && sub === "retry") {
    const jobId = args[0];
    if (!jobId) {
      return { lines: [respond("missing job id", "error")] };
    }
    const result = await retryWork(jobId);
    if (result.ok && result.data) {
      ctx.dispatch({
        type: "EVENT_RECEIVED",
        payload: {
          name: "gastown.job.retried",
          timestamp: new Date().toISOString(),
          payload: { job_id: result.data.id, status: result.data.status },
          source: "tauri",
        },
      });
      return {
        lines: [
          respond(`job retried :: ${result.data.id.slice(0, 8)}`),
          respond(`new status :: ${result.data.status}`),
        ],
      };
    }
    return { lines: [respond(`retry failed :: ${result.error?.message ?? "unknown error"}`, "error")] };
  }

  if (verb === "job" && sub === "stats") {
    const result = await getQueueStats();
    if (result.ok && result.data) {
      const stats = result.data;
      return {
        lines: [
          respond("--- job board stats ---", "system"),
          respond(`queued    :: ${stats.queued}`),
          respond(`running   :: ${stats.running}`),
          respond(`cached    :: ${stats.checkpointed}`),
          respond(`extracted :: ${stats.done}`),
          respond(`flatlined :: ${stats.failed}`),
          respond(`abandoned :: ${stats.abandoned}`),
        ],
      };
    }
    return { lines: [respond("failed to fetch stats", "error")] };
  }

  // === LEGACY AGENT RUNS ===

  if (verb === "runs") {
    const events = ctx.appState.agent.events.slice(0, 6);
    if (events.length === 0) {
      return { lines: [respond("no agent runs yet")] };
    }
    const lines = events.map(
      (event) => `${event.status} :: ${event.summary} (${event.timestamp})`
    );
    return { lines: lines.map((line) => respond(line)) };
  }

  if (verb === "run" && sub === "start") {
    let repoPath = ctx.repoRoot;
    const flagIndex = args.findIndex((value) => value === "--repo");
    if (flagIndex !== -1) {
      repoPath = args[flagIndex + 1] ?? repoPath;
    }
    if (!repoPath) {
      return { lines: [respond("missing context :: set repo root", "error")] };
    }
    const result = await startAgentRun(repoPath, true);
    if (result.ok && result.data) {
      if (!window.__TAURI__ && import.meta.env.VITE_USE_MOCKS === "true") {
        ctx.dispatch({
          type: "EVENT_RECEIVED",
          payload: {
            name: "agent.run.started",
            timestamp: new Date().toISOString(),
            payload: {
              run_id: result.data.run_id,
              repo_id: repoPath,
              status: "started",
              summary: "Run initiated from agent ops terminal.",
            },
            source: "mock",
          },
        });
      }
      return {
        lines: [
          respond(`run started :: ${result.data.run_id}`),
          respond(`repo :: ${repoPath}`),
        ],
      };
    }
    return { lines: [respond("run start failed", "error")] };
  }

  if (verb === "run" && sub === "cancel") {
    const runId = args[0] ?? ctx.appState.agent.activeRunId;
    if (!runId) {
      return { lines: [respond("missing run id", "error")] };
    }
    await cancelAgentRun(runId);
    return { lines: [respond(`run cancelled :: ${runId}`)] };
  }

  if (verb === "run" && sub === "tail") {
    const events = ctx.appState.agent.events.slice(0, 5);
    if (events.length === 0) {
      return { lines: [respond("no run events")] };
    }
    const lines = events.map(
      (event) => `${event.status.toUpperCase()} :: ${event.summary}`
    );
    return { lines: lines.map((line) => respond(line)) };
  }

  return { lines: [respond("unknown command :: type help", "error")] };
};

const handleCityScan = async (
  input: string,
  ctx: TerminalContext
): Promise<TerminalCommandResult> => {
  const tokens = input.split(/\s+/);
  const verb = tokens[0] ?? "";
  const sub = tokens[1] ?? "";
  const args = tokens.slice(2);

  if (verb === "help") {
    return {
      lines: [
        respond("city_scan :: commands"),
        ...baseHelp.map((line) => respond(line, "system")),
        respond("root set <path>"),
        respond("scan"),
        respond("layout rebuild"),
        respond("snapshot save"),
      ],
    };
  }

  if (verb === "root" && sub === "set") {
    const path = args[0];
    if (!path) {
      return { lines: [respond("missing path", "error")] };
    }
    ctx.setRepoRoot(path);
    return { lines: [respond(`root set :: ${path}`)] };
  }

  if (verb === "scan") {
    if (!ctx.repoRoot) {
      return { lines: [respond("missing context :: set repo root", "error")] };
    }
    const scanResult = await scanRepos(ctx.repoRoot);
    if (!scanResult.ok || !scanResult.data) {
      return { lines: [respond("scan failed", "error")] };
    }
    const layoutResult = await buildLayout(scanResult.data.repos);
    if (!layoutResult.ok || !layoutResult.data) {
      return { lines: [respond("layout build failed", "error")] };
    }
    ctx.dispatch({ type: "WORLD_LAYOUT_SNAPSHOT", payload: layoutResult.data });
    ctx.setLastScan({
      scanId: scanResult.data.scan_id,
      repos: scanResult.data.repos,
      layout: layoutResult.data,
    });
    return {
      lines: [
        respond(`scan complete :: ${scanResult.data.repos.length} repos`),
        respond("layout rebuilt :: world updated"),
      ],
    };
  }

  if (verb === "layout" && sub === "rebuild") {
    if (ctx.lastScan.repos.length === 0) {
      return { lines: [respond("no scan data :: run scan first", "error")] };
    }
    const layoutResult = await buildLayout(ctx.lastScan.repos);
    if (!layoutResult.ok || !layoutResult.data) {
      return { lines: [respond("layout build failed", "error")] };
    }
    ctx.dispatch({ type: "WORLD_LAYOUT_SNAPSHOT", payload: layoutResult.data });
    ctx.setLastScan({ ...ctx.lastScan, layout: layoutResult.data });
    return { lines: [respond("layout rebuilt :: world updated")] };
  }

  if (verb === "snapshot" && sub === "save") {
    if (!ctx.lastScan.scanId || !ctx.lastScan.layout) {
      return { lines: [respond("missing scan data :: run scan first", "error")] };
    }
    const input: SaveWorldSnapshotInput = {
      scan_id: ctx.lastScan.scanId,
      entities: ctx.lastScan.layout.entities,
    };
    const result = await saveWorldSnapshot(input);
    if (result.ok && result.data) {
      ctx.dispatch({
        type: "EVENT_RECEIVED",
        payload: {
          name: "world.snapshot.saved",
          timestamp: new Date().toISOString(),
          payload: { snapshot_id: result.data },
          source: "mock",
        },
      });
      return { lines: [respond(`snapshot saved :: ${result.data}`)] };
    }
    return { lines: [respond("snapshot failed", "error")] };
  }

  return { lines: [respond("unknown command :: type help", "error")] };
};

const handleArSettings = async (
  input: string,
  ctx: TerminalContext
): Promise<TerminalCommandResult> => {
  if (ctx.progression.deck.deckTier < 5) {
    return { lines: [respond("access denied :: tier 5 required", "error")] };
  }

  const tokens = input.split(/\s+/);
  const verb = tokens[0] ?? "";
  const sub = tokens[1] ?? "";
  const args = tokens.slice(2);

  if (verb === "help" || (verb === "hud" && sub === "help")) {
    return {
      lines: [
        respond("ar_settings :: commands"),
        ...baseHelp.map((line) => respond(line, "system")),
        respond("hud on|off"),
        respond("hud status"),
        respond("hud widgets"),
        respond("hud widget enable <id>"),
        respond("hud widget disable <id>"),
        respond("hud preset list"),
        respond("hud preset apply <id>"),
      ],
    };
  }

  if (verb === "hud" && sub === "status") {
    const hud = ctx.progression.deck.hud;
    const unlocked = resolveUnlockedWidgets(ctx.progression.deck.deckTier);
    const enabled =
      ctx.progression.deck.deckTier >= 5 && hud?.widgets?.length
        ? hud.widgets
        : unlocked;
    return {
      lines: [
        respond(`hud ${hud?.enabled ? "enabled" : "disabled"}`),
        respond(`tier ${ctx.progression.deck.deckTier}`),
        ...formatList("widgets", enabled as string[]).map((line) => respond(line)),
      ],
    };
  }

  if (verb === "hud" && (sub === "on" || sub === "off")) {
    const enabled = sub === "on";
    const next = {
      ...ctx.progression,
      deck: {
        ...ctx.progression.deck,
        hud: {
          enabled,
          widgets: ctx.progression.deck.hud?.widgets ?? [],
          presets: ctx.progression.deck.hud?.presets ?? [],
        },
      },
    };
    await persistProgression(ctx, next, { deck: next.deck });
    return { lines: [respond(`hud ${enabled ? "enabled" : "disabled"}`)] };
  }

  if (verb === "hud" && sub === "widgets") {
    const unlocked = resolveUnlockedWidgets(ctx.progression.deck.deckTier);
    const current = ctx.progression.deck.hud?.widgets ?? [];
    return {
      lines: [
        respond("unlocked widgets"),
        ...unlocked.map((widget) =>
          respond(`${widget}${current.includes(widget) ? " :: enabled" : ""}`)
        ),
      ],
    };
  }

  if (verb === "hud" && sub === "widget") {
    const action = args[0];
    const widget = args[1];
    if (!widget || !HUD_WIDGETS.includes(widget as (typeof HUD_WIDGETS)[number])) {
      return { lines: [respond("unknown widget id", "error")] };
    }
    const unlocked = resolveUnlockedWidgets(ctx.progression.deck.deckTier);
    if (!unlocked.includes(widget as (typeof HUD_WIDGETS)[number])) {
      return { lines: [respond("locked widget :: upgrade deck", "error")] };
    }
    const current = new Set(ctx.progression.deck.hud?.widgets ?? []);
    if (action === "enable") {
      current.add(widget);
    } else if (action === "disable") {
      current.delete(widget);
    } else {
      return { lines: [respond("unknown action :: enable|disable", "error")] };
    }
    const next = {
      ...ctx.progression,
      deck: {
        ...ctx.progression.deck,
        hud: {
          enabled: ctx.progression.deck.hud?.enabled ?? true,
          widgets: Array.from(current),
          presets: ctx.progression.deck.hud?.presets ?? [],
        },
      },
    };
    await persistProgression(ctx, next, { deck: next.deck });
    return { lines: [respond(`widget ${action} :: ${widget}`)] };
  }

  if (verb === "hud" && sub === "preset") {
    const action = args[0];
    const preset = args[1];
    if (action === "list") {
      const lines = Object.entries(HUD_PRESETS).map(
        ([id, widgets]) => `${id} :: ${widgets.join(", ")}`
      );
      return { lines: lines.map((line) => respond(line)) };
    }
    if (action === "apply") {
      if (!preset || !HUD_PRESETS[preset]) {
        return { lines: [respond("unknown preset", "error")] };
      }
      const next = {
        ...ctx.progression,
        deck: {
          ...ctx.progression.deck,
          hud: {
            enabled: true,
            widgets: HUD_PRESETS[preset],
            presets: [preset],
          },
        },
      };
      await persistProgression(ctx, next, { deck: next.deck });
      return { lines: [respond(`preset applied :: ${preset}`)] };
    }
  }

  return { lines: [respond("unknown command :: type help", "error")] };
};

export const executeTerminalCommand = async (
  input: string,
  ctx: TerminalContext
): Promise<TerminalCommandResult> => {
  const trimmed = input.trim();
  if (!trimmed) {
    return { lines: [] };
  }

  if (ctx.terminalApp === "mission_board") {
    return handleMissionBoard(trimmed, ctx);
  }
  if (ctx.terminalApp === "clinic") {
    return handleClinic(trimmed, ctx);
  }
  if (ctx.terminalApp === "vendor") {
    return handleVendor(trimmed, ctx);
  }
  if (ctx.terminalApp === "loadout") {
    return handleLoadout(trimmed, ctx);
  }
  if (ctx.terminalApp === "agent_ops") {
    return handleAgentOps(trimmed, ctx);
  }
  if (ctx.terminalApp === "city_scan") {
    return handleCityScan(trimmed, ctx);
  }
  if (ctx.terminalApp === "ar_settings") {
    return handleArSettings(trimmed, ctx);
  }

  return { lines: [respond("unknown terminal app", "error")] };
};

export const renderTerminalLines = (input: string, lines: TerminalLine[]) =>
  withPrompt(input, lines);
