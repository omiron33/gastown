export type AssetCategory =
  | "building"
  | "prop"
  | "npc"
  | "ice"
  | "marker"
  // Standee categories
  | "terminal"
  | "character"
  | "enemy"
  | "drone"
  | "vehicle"
  | "terrain"
  | "unknown";

export type AssetEntry = {
  id: string;
  path: string;
  category: AssetCategory;
  scale: number;
  pivot: string;
  source?: string;
  license?: string;
  attribution?: string;
  collider?: string;
  tags?: string[];
  lod?: string | null;
  lods?: string[] | null;
  triangles?: number;
  textureMax?: number;
  bounds?: { min: [number, number, number]; max: [number, number, number] };
};

export type AssetManifest = {
  assets: AssetEntry[];
};
