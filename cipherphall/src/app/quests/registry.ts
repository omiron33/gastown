import { QuestTemplateLoader } from "./loader";
import { QuestTemplate, QuestIndex } from "./schemas/questTemplate";

class QuestRegistry {
  private loader: QuestTemplateLoader;
  private templates: Map<string, QuestTemplate> = new Map();
  private chains: Map<string, string[]> = new Map();
  private initialized = false;

  constructor() {
    this.loader = new QuestTemplateLoader();
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;

    const index = await this.loader.loadIndex();
    const templates = await this.loader.loadAll();

    for (const template of templates) {
      this.templates.set(template.slug, template);
    }

    if (index.chains) {
      for (const chain of index.chains) {
        this.chains.set(chain.id, chain.quests);
      }
    }

    this.initialized = true;
  }

  isInitialized(): boolean {
    return this.initialized;
  }

  getTemplate(slug: string): QuestTemplate | undefined {
    return this.templates.get(slug);
  }

  getTemplatesByCategory(category: string): QuestTemplate[] {
    return Array.from(this.templates.values()).filter(
      (t) => t.category === category
    );
  }

  getAllTemplates(): QuestTemplate[] {
    return Array.from(this.templates.values());
  }

  getChain(chainId: string): string[] {
    return this.chains.get(chainId) ?? [];
  }

  getNextInChain(chainId: string, currentSlug: string): string | null {
    const chain = this.getChain(chainId);
    const index = chain.indexOf(currentSlug);
    if (index === -1 || index === chain.length - 1) return null;
    return chain[index + 1];
  }

  findChainContaining(slug: string): string | null {
    for (const [chainId, quests] of this.chains) {
      if (quests.includes(slug)) {
        return chainId;
      }
    }
    return null;
  }

  getChainProgress(
    chainId: string,
    completedSlugs: string[]
  ): { completed: number; total: number } {
    const chain = this.getChain(chainId);
    const completed = chain.filter((slug) => completedSlugs.includes(slug)).length;
    return { completed, total: chain.length };
  }

  getAllSlugs(): string[] {
    return Array.from(this.templates.keys());
  }

  getAllChainIds(): string[] {
    return Array.from(this.chains.keys());
  }

  async getAvailableQuests(
    questFlags: Record<string, boolean>,
    completedQuests: string[],
    inventory: string[],
    level: number,
    reputation: Record<string, number> = {}
  ): Promise<QuestTemplate[]> {
    await this.initialize();
    return this.loader.getAvailableQuests(
      questFlags,
      completedQuests,
      inventory,
      level,
      reputation
    );
  }

  reset(): void {
    this.templates.clear();
    this.chains.clear();
    this.initialized = false;
    this.loader.clearCache();
  }
}

export const questRegistry = new QuestRegistry();
