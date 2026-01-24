import {
  CityEntity,
  RepoInfo,
  WorldLayoutResult,
} from "../../tauri/types";
import {
  getArray,
  getRecord,
  getString,
  scrubPromptKeys,
} from "./common";
import { DistrictView, WorldEntityView, WorldLayoutView } from "../types";

const defaultTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  scale: { x: 1, y: 1, z: 1 },
};

const resolveActivityTier = (
  repoId: string | null,
  repoIndex: Map<string, RepoInfo>
): WorldEntityView["activityTier"] => {
  if (!repoId) {
    return "unknown";
  }
  const repo = repoIndex.get(repoId);
  return repo?.activity_tier ?? "unknown";
};

const resolveEntityLabel = (
  entity: CityEntity,
  repoIndex: Map<string, RepoInfo>
): string | null => {
  if (entity.repo_id) {
    return repoIndex.get(entity.repo_id)?.name ?? null;
  }
  const state = getRecord(entity.state);
  return getString(state?.label) ?? null;
};

const normalizeEntity = (
  entity: CityEntity,
  repoIndex: Map<string, RepoInfo>
): WorldEntityView => {
  const cleanedState = scrubPromptKeys(entity.state);
  return {
    id: entity.id,
    type: entity.type ?? "unknown",
    repoId: entity.repo_id,
    districtId: entity.district_id,
    transform: entity.transform ?? defaultTransform,
    state: getRecord(cleanedState) ?? {},
    activityTier: resolveActivityTier(entity.repo_id, repoIndex),
    label: resolveEntityLabel(entity, repoIndex),
  };
};

const buildDistricts = (
  entities: CityEntity[],
  repoIndex: Map<string, RepoInfo>
): DistrictView[] => {
  const seen = new Map<string, DistrictView>();
  entities.forEach((entity) => {
    if (!seen.has(entity.district_id)) {
      const activityLevel = resolveActivityTier(entity.repo_id, repoIndex);
      seen.set(entity.district_id, {
        id: entity.district_id,
        name: entity.district_id,
        type: "unknown",
        activityLevel,
      });
    }
  });
  return Array.from(seen.values());
};

export const normalizeWorldLayout = (
  layout: WorldLayoutResult,
  repos: RepoInfo[] = []
): WorldLayoutView => {
  const repoIndex = new Map(repos.map((repo) => [repo.id, repo]));
  const entities = getArray(layout.entities) as CityEntity[];
  const normalizedEntities = entities.map((entity) =>
    normalizeEntity(entity, repoIndex)
  );

  return {
    worldId: layout.world_state_id ?? "unknown",
    seed: layout.seed ?? "unknown",
    generatedAt: layout.generated_at ?? new Date().toISOString(),
    districts: buildDistricts(entities, repoIndex),
    entities: normalizedEntities,
  };
};

export const mergeWorldLayouts = (
  current: WorldLayoutView | null,
  incoming: WorldLayoutView
): WorldLayoutView => {
  if (!current) {
    return incoming;
  }

  const previousEntities = new Map(
    current.entities.map((entity) => [entity.id, entity])
  );

  const mergedEntities = incoming.entities.map((entity) => {
    const previous = previousEntities.get(entity.id);
    if (!previous) {
      return entity;
    }
    return {
      ...entity,
      state: {
        ...previous.state,
        ...entity.state,
      },
    };
  });

  return {
    ...incoming,
    entities: mergedEntities,
  };
};
