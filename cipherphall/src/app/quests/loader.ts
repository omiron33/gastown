import {
  QuestTemplateSchema,
  QuestIndexSchema,
  QuestTemplate,
  QuestIndex,
} from "./schemas/questTemplate";

export class QuestTemplateLoader {
  private basePath: string;
  private cache: Map<string, QuestTemplate> = new Map();
  private indexCache: QuestIndex | null = null;

  constructor(basePath: string = "/quests") {
    this.basePath = basePath;
  }

  async loadIndex(): Promise<QuestIndex> {
    if (this.indexCache) {
      return this.indexCache;
    }

    const response = await fetch(`${this.basePath}/index.json`);
    if (!response.ok) {
      throw new Error(`Failed to load quest index: ${response.statusText}`);
    }

    const raw = await response.json();
    const result = QuestIndexSchema.safeParse(raw);

    if (!result.success) {
      throw new Error(`Invalid quest index: ${result.error.message}`);
    }

    this.indexCache = result.data;
    return result.data;
  }

  async loadTemplate(slug: string): Promise<QuestTemplate> {
    if (this.cache.has(slug)) {
      return this.cache.get(slug)!;
    }

    const index = await this.loadIndex();
    const entry = index.templates.find((t) => t.slug === slug);

    if (!entry) {
      throw new Error(`Quest template not found: ${slug}`);
    }

    const response = await fetch(`${this.basePath}/${entry.path}`);
    if (!response.ok) {
      throw new Error(`Failed to load quest template ${slug}: ${response.statusText}`);
    }

    const raw = await response.json();
    const result = QuestTemplateSchema.safeParse(raw);

    if (!result.success) {
      throw new Error(`Invalid quest template ${slug}: ${result.error.message}`);
    }

    this.cache.set(slug, result.data);
    return result.data;
  }

  async loadAll(): Promise<QuestTemplate[]> {
    const index = await this.loadIndex();
    const templates: QuestTemplate[] = [];

    for (const entry of index.templates) {
      const template = await this.loadTemplate(entry.slug);
      templates.push(template);
    }

    return templates;
  }

  async getAvailableQuests(
    questFlags: Record<string, boolean>,
    completedQuests: string[],
    inventory: string[],
    level: number,
    reputation: Record<string, number> = {}
  ): Promise<QuestTemplate[]> {
    const all = await this.loadAll();
    return all.filter((template) =>
      this.meetsUnlockRequirements(
        template,
        questFlags,
        completedQuests,
        inventory,
        level,
        reputation
      )
    );
  }

  private meetsUnlockRequirements(
    template: QuestTemplate,
    questFlags: Record<string, boolean>,
    completedQuests: string[],
    inventory: string[],
    level: number,
    reputation: Record<string, number>
  ): boolean {
    if (!template.unlock_gates || template.unlock_gates.length === 0) {
      return true;
    }

    return template.unlock_gates.every((gate) => {
      switch (gate.type) {
        case "flag":
          return questFlags[gate.key] === gate.value;
        case "quest_complete":
          return completedQuests.includes(gate.key);
        case "item":
          return inventory.includes(gate.key);
        case "level":
          return level >= (gate.value as number);
        case "reputation": {
          const [faction, required] = gate.key.split(":");
          const current = reputation[faction] ?? 0;
          return current >= (required ? parseInt(required, 10) : (gate.value as number));
        }
        default:
          return true;
      }
    });
  }

  clearCache(): void {
    this.cache.clear();
    this.indexCache = null;
  }
}
