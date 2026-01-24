import { AssetEntry, AssetManifest } from "./manifest";

/**
 * Catalog requirement entry (from asset-catalog.json)
 */
type CatalogRequirement = {
  id: string;
  linkedPoiIds?: string[];
  existsInManifest?: boolean;
};

type AssetCatalog = {
  requirements: CatalogRequirement[];
};

export const loadAssetManifest = async (): Promise<AssetManifest> => {
  try {
    const manifest = await import("../../../assets/manifests/assets.json");
    return (manifest.default ?? manifest) as AssetManifest;
  } catch {
    const response = await fetch("/manifests/assets.json");
    if (!response.ok) {
      throw new Error(`Failed to load asset manifest: ${response.status}`);
    }
    return (await response.json()) as AssetManifest;
  }
};

export const groupAssetsByCategory = (assets: AssetEntry[]) => {
  return assets.reduce<Record<string, AssetEntry[]>>((acc, asset) => {
    const category = asset.category ?? "unknown";
    acc[category] = acc[category] ?? [];
    acc[category].push(asset);
    return acc;
  }, {});
};

export const resolveAsset = (
  assets: AssetEntry[],
  id: string
): AssetEntry | null => {
  return assets.find((asset) => asset.id === id) ?? null;
};

/**
 * Load the asset catalog (pipeline requirements with linkedPoiIds)
 */
export const loadAssetCatalog = async (): Promise<AssetCatalog> => {
  try {
    const catalog = await import("../../../assets/pipeline/asset-catalog.json");
    return (catalog.default ?? catalog) as AssetCatalog;
  } catch {
    const response = await fetch("/pipeline/asset-catalog.json");
    if (!response.ok) {
      console.warn("Failed to load asset catalog, using empty");
      return { requirements: [] };
    }
    return (await response.json()) as AssetCatalog;
  }
};

/**
 * Build a mapping from POI ID to asset ID based on linkedPoiIds
 * Only includes assets that exist in the manifest
 */
export const buildPoiToAssetMap = (
  manifest: AssetManifest,
  catalog: AssetCatalog
): Map<string, string> => {
  const manifestIds = new Set(manifest.assets.map((a) => a.id));
  const poiToAsset = new Map<string, string>();

  for (const req of catalog.requirements) {
    // Only map assets that exist in the manifest (i.e., are integrated)
    if (!manifestIds.has(req.id)) {
      continue;
    }
    // Map each linked POI to this asset
    if (req.linkedPoiIds && req.linkedPoiIds.length > 0) {
      for (const poiId of req.linkedPoiIds) {
        // Later entries override earlier ones (allows newer assets to replace old)
        poiToAsset.set(poiId, req.id);
      }
    }
  }

  return poiToAsset;
};

/**
 * Load manifest and catalog, build POI mapping
 * Returns both the manifest and the POI-to-asset map
 */
export const loadAssetsWithPoiMapping = async (): Promise<{
  manifest: AssetManifest;
  poiToAsset: Map<string, string>;
}> => {
  const [manifest, catalog] = await Promise.all([
    loadAssetManifest(),
    loadAssetCatalog(),
  ]);
  const poiToAsset = buildPoiToAssetMap(manifest, catalog);
  return { manifest, poiToAsset };
};
