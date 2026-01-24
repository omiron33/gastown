// src/app/world/boards/HexFloorGenerator.tsx
// Procedural hexagonal grid floor generator for Card Hunter-style hub

import { useMemo, useState, useCallback } from "react";
import * as THREE from "three";

import { hexKey, hexesInRange, hexDistance, HEX_SIZE } from "../../combat/grid/hexGrid";
import type { HexCoord } from "../../combat/types";
import { HexFloorTile } from "./HexFloorTile";
import {
  type FloorTerrainType,
  type FloorTileVariant,
  type FloorTileConfig,
  createDefaultFloorTileConfig,
  HEX_FLOOR_COLORS,
  TERRAIN_MATERIALS,
  VARIANT_MODIFIERS,
  EDGE_GLOW_CONFIG,
} from "./floorMaterials";
import { boardHexKey } from "./types";

// ============================================================================
// Types
// ============================================================================

/** Grid shape type */
export type GridShape =
  | "rectangular"  // Standard rectangular grid
  | "hexagonal"    // Hexagonal-shaped grid (pointy borders)
  | "circular"     // Circular grid (within radius)
  | "custom";      // Custom shape via include list

/** Single hex configuration override */
export type HexOverride = {
  coord: HexCoord;
  terrain?: FloorTerrainType;
  variant?: FloorTileVariant;
  elevation?: number;
  glowIntensity?: number;
  edgeGlowColor?: string;
  showCircuitPattern?: boolean;
};

/** Floor generator configuration */
export type HexFloorGeneratorConfig = {
  /** Grid shape */
  shape: GridShape;

  /** Grid center (hex coord) */
  center?: HexCoord;

  /** For rectangular: grid width in hexes */
  width?: number;

  /** For rectangular: grid height in hexes */
  height?: number;

  /** For hexagonal/circular: radius from center */
  radius?: number;

  /** For custom shape: explicit list of hexes to include */
  includeHexes?: HexCoord[];

  /** Default terrain for all tiles */
  defaultTerrain?: FloorTerrainType;

  /** Default variant for all tiles */
  defaultVariant?: FloorTileVariant;

  /** Per-hex overrides */
  hexOverrides?: HexOverride[];

  /** Enable edge glow on all tiles */
  showEdgeGlow?: boolean;

  /** Enable pulse animation */
  enablePulse?: boolean;

  /** Show circuit patterns on special tiles */
  showCircuitPatterns?: boolean;

  /** Global glow intensity multiplier */
  glowIntensityMultiplier?: number;
};

export type HexFloorGeneratorProps = HexFloorGeneratorConfig & {
  /** Hex click handler */
  onHexClick?: (coord: HexCoord, config: FloorTileConfig) => void;

  /** Hex hover handler */
  onHexHover?: (coord: HexCoord | null) => void;

  /** Currently selected hex */
  selectedHex?: HexCoord | null;

  /** Children to render on top of floor */
  children?: React.ReactNode;
};

// ============================================================================
// Grid Generation Functions
// ============================================================================

/** Generate rectangular hex grid */
function generateRectangularGrid(
  width: number,
  height: number,
  center: HexCoord = { q: 0, r: 0 }
): HexCoord[] {
  const hexes: HexCoord[] = [];

  // Offset to center the grid
  const halfWidth = Math.floor(width / 2);
  const halfHeight = Math.floor(height / 2);

  for (let r = -halfHeight; r <= halfHeight; r++) {
    const rOffset = Math.floor(r / 2);
    for (let q = -halfWidth - rOffset; q <= halfWidth - rOffset; q++) {
      hexes.push({
        q: center.q + q,
        r: center.r + r,
      });
    }
  }

  return hexes;
}

/** Generate hexagonal-shaped grid */
function generateHexagonalGrid(
  radius: number,
  center: HexCoord = { q: 0, r: 0 }
): HexCoord[] {
  return hexesInRange(center, radius);
}

/** Generate circular grid (all hexes within radius) */
function generateCircularGrid(
  radius: number,
  center: HexCoord = { q: 0, r: 0 }
): HexCoord[] {
  // Same as hexagonal for hex grids
  return hexesInRange(center, radius);
}

/** Generate grid based on shape config */
function generateGrid(config: HexFloorGeneratorConfig): HexCoord[] {
  const center = config.center ?? { q: 0, r: 0 };

  switch (config.shape) {
    case "rectangular":
      return generateRectangularGrid(
        config.width ?? 10,
        config.height ?? 10,
        center
      );

    case "hexagonal":
    case "circular":
      return generateHexagonalGrid(config.radius ?? 5, center);

    case "custom":
      return config.includeHexes ?? [];

    default:
      return [];
  }
}

// ============================================================================
// Tile Config Builder
// ============================================================================

/** Build tile config map from overrides */
function buildTileConfigs(
  hexes: HexCoord[],
  defaultTerrain: FloorTerrainType,
  defaultVariant: FloorTileVariant,
  overrides: HexOverride[]
): Map<string, FloorTileConfig & HexOverride> {
  const configs = new Map<string, FloorTileConfig & HexOverride>();

  // Create default configs for all hexes
  for (const coord of hexes) {
    const key = boardHexKey(coord);
    configs.set(key, {
      ...createDefaultFloorTileConfig(defaultTerrain),
      coord,
      variant: defaultVariant,
    });
  }

  // Apply overrides
  for (const override of overrides) {
    const key = boardHexKey(override.coord);
    const existing = configs.get(key);
    if (existing) {
      configs.set(key, {
        ...existing,
        ...override,
      });
    }
  }

  return configs;
}

// ============================================================================
// Batched Rendering Components
// ============================================================================

type BatchedFloorSurfaceProps = {
  hexes: HexCoord[];
  configs: Map<string, FloorTileConfig & HexOverride>;
};

/** Batched floor surface rendering using merged geometry */
function BatchedFloorSurface({ hexes, configs }: BatchedFloorSurfaceProps) {
  // Group hexes by terrain type for batch rendering
  const hexesByTerrain = useMemo(() => {
    const groups = new Map<FloorTerrainType, HexCoord[]>();

    for (const coord of hexes) {
      const key = boardHexKey(coord);
      const config = configs.get(key);
      const terrain = config?.terrain ?? "walkable";

      if (!groups.has(terrain)) {
        groups.set(terrain, []);
      }
      groups.get(terrain)!.push(coord);
    }

    return groups;
  }, [hexes, configs]);

  // Create merged geometry for each terrain type
  const geometriesByTerrain = useMemo(() => {
    const result = new Map<FloorTerrainType, THREE.BufferGeometry>();

    hexesByTerrain.forEach((terrainHexes, terrain) => {
      const geometry = createMergedHexGeometry(terrainHexes, configs);
      result.set(terrain, geometry);
    });

    return result;
  }, [hexesByTerrain, configs]);

  return (
    <group>
      {Array.from(geometriesByTerrain.entries()).map(([terrain, geometry]) => {
        const config = TERRAIN_MATERIALS[terrain];
        return (
          <mesh key={terrain} geometry={geometry} receiveShadow castShadow>
            <meshStandardMaterial
              color={config.baseColor}
              roughness={config.roughness}
              metalness={config.metalness}
              emissive={config.emissive}
              emissiveIntensity={config.emissiveIntensity}
            />
          </mesh>
        );
      })}
    </group>
  );
}

/** Create merged geometry for hex tiles */
function createMergedHexGeometry(
  hexes: HexCoord[],
  configs: Map<string, FloorTileConfig & HexOverride>
): THREE.BufferGeometry {
  const hexShape = createHexShape(HEX_SIZE * 0.98);
  const extrudeSettings = {
    depth: 0.08,
    bevelEnabled: false,
  };

  const geometries: THREE.ExtrudeGeometry[] = [];

  for (const coord of hexes) {
    const key = boardHexKey(coord);
    const config = configs.get(key);
    const elevation = config?.elevation ?? 0;

    // Convert hex coord to world position
    const x = HEX_SIZE * (Math.sqrt(3) * coord.q + (Math.sqrt(3) / 2) * coord.r);
    const z = HEX_SIZE * (3 / 2) * coord.r;

    const geo = new THREE.ExtrudeGeometry(hexShape, extrudeSettings);
    geo.rotateX(-Math.PI / 2);
    geo.translate(x, elevation, z);
    geometries.push(geo);
  }

  if (geometries.length === 0) {
    return new THREE.BufferGeometry();
  }

  return mergeGeometries(geometries);
}

/** Create a hexagon shape */
function createHexShape(size: number): THREE.Shape {
  const shape = new THREE.Shape();
  const corners = getHexCorners(size);

  shape.moveTo(corners[0].x, corners[0].z);
  for (let i = 1; i < 6; i++) {
    shape.lineTo(corners[i].x, corners[i].z);
  }
  shape.closePath();

  return shape;
}

/** Get hex corner positions */
function getHexCorners(size: number): Array<{ x: number; z: number }> {
  const corners: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6;
    corners.push({
      x: size * Math.cos(angle),
      z: size * Math.sin(angle),
    });
  }
  return corners;
}

/** Merge multiple geometries */
function mergeGeometries(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (geometries.length === 0) return new THREE.BufferGeometry();
  if (geometries.length === 1) return geometries[0];

  let totalVertices = 0;
  geometries.forEach((geo) => {
    const pos = geo.getAttribute("position");
    if (pos) totalVertices += pos.count;
  });

  const positions = new Float32Array(totalVertices * 3);
  const normals = new Float32Array(totalVertices * 3);

  let offset = 0;
  geometries.forEach((geo) => {
    const pos = geo.getAttribute("position");
    const norm = geo.getAttribute("normal");

    if (pos) {
      positions.set(pos.array, offset * 3);
      if (norm) {
        normals.set(norm.array, offset * 3);
      }
      offset += pos.count;
    }
  });

  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  merged.setAttribute("normal", new THREE.BufferAttribute(normals, 3));

  return merged;
}

// ============================================================================
// Edge Glow Batch Rendering
// ============================================================================

type BatchedEdgeGlowProps = {
  hexes: HexCoord[];
  configs: Map<string, FloorTileConfig & HexOverride>;
  showEdgeGlow: boolean;
  glowIntensityMultiplier: number;
};

/** Batched edge glow lines */
function BatchedEdgeGlow({
  hexes,
  configs,
  showEdgeGlow,
  glowIntensityMultiplier,
}: BatchedEdgeGlowProps) {
  if (!showEdgeGlow) return null;

  // Group by glow color
  const hexesByColor = useMemo(() => {
    const groups = new Map<string, HexCoord[]>();

    for (const coord of hexes) {
      const key = boardHexKey(coord);
      const config = configs.get(key);
      const variant = config?.variant ?? "normal";
      const terrain = config?.terrain ?? "walkable";

      const color =
        config?.edgeGlowColor ||
        VARIANT_MODIFIERS[variant].edgeGlowColor ||
        TERRAIN_MATERIALS[terrain].glowColor;

      if (!groups.has(color)) {
        groups.set(color, []);
      }
      groups.get(color)!.push(coord);
    }

    return groups;
  }, [hexes, configs]);

  // Create line geometries
  const lineGeometries = useMemo(() => {
    const result: Array<{ color: string; geometry: THREE.BufferGeometry }> = [];

    hexesByColor.forEach((colorHexes, color) => {
      const points: THREE.Vector3[] = [];
      const corners = getHexCorners(HEX_SIZE * 0.98);

      for (const coord of colorHexes) {
        const key = boardHexKey(coord);
        const config = configs.get(key);
        const elevation = config?.elevation ?? 0;

        const x = HEX_SIZE * (Math.sqrt(3) * coord.q + (Math.sqrt(3) / 2) * coord.r);
        const z = HEX_SIZE * (3 / 2) * coord.r;
        const y = elevation + EDGE_GLOW_CONFIG.heightOffset + 0.08;

        // Draw hex outline
        for (let i = 0; i < 6; i++) {
          const c1 = corners[i];
          const c2 = corners[(i + 1) % 6];
          points.push(
            new THREE.Vector3(x + c1.x, y, z + c1.z),
            new THREE.Vector3(x + c2.x, y, z + c2.z)
          );
        }
      }

      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      result.push({ color, geometry });
    });

    return result;
  }, [hexesByColor, configs]);

  return (
    <group>
      {lineGeometries.map(({ color, geometry }, index) => (
        <lineSegments key={`${color}-${index}`} geometry={geometry}>
          <lineBasicMaterial
            color={color}
            transparent
            opacity={EDGE_GLOW_CONFIG.baseOpacity * glowIntensityMultiplier}
            depthWrite={false}
          />
        </lineSegments>
      ))}
    </group>
  );
}

// ============================================================================
// Interactive Overlay
// ============================================================================

type InteractiveOverlayProps = {
  hexes: HexCoord[];
  configs: Map<string, FloorTileConfig & HexOverride>;
  hoveredHex: string | null;
  selectedHex: HexCoord | null;
  onHexClick: (coord: HexCoord, config: FloorTileConfig) => void;
  onHexEnter: (coord: HexCoord) => void;
  onHexLeave: () => void;
};

/** Individual hex interaction overlays */
function InteractiveOverlay({
  hexes,
  configs,
  hoveredHex,
  selectedHex,
  onHexClick,
  onHexEnter,
  onHexLeave,
}: InteractiveOverlayProps) {
  const selectedKey = selectedHex ? boardHexKey(selectedHex) : null;

  return (
    <group>
      {hexes.map((coord) => {
        const key = boardHexKey(coord);
        const config = configs.get(key)!;
        const isHovered = hoveredHex === key;
        const isSelected = selectedKey === key;

        // Calculate position
        const x = HEX_SIZE * (Math.sqrt(3) * coord.q + (Math.sqrt(3) / 2) * coord.r);
        const z = HEX_SIZE * (3 / 2) * coord.r;
        const y = (config?.elevation ?? 0) + 0.12;

        // Determine overlay appearance
        const overlayColor = isSelected ? "#00ffff" : isHovered ? "#ffffff" : "#000000";
        const overlayOpacity = isSelected ? 0.3 : isHovered ? 0.15 : 0;

        return (
          <mesh
            key={key}
            position={[x, y, z]}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onHexClick(coord, config);
            }}
            onPointerEnter={(e) => {
              e.stopPropagation();
              onHexEnter(coord);
            }}
            onPointerLeave={(e) => {
              e.stopPropagation();
              onHexLeave();
            }}
          >
            <circleGeometry args={[HEX_SIZE * 0.95, 6]} />
            <meshBasicMaterial
              color={overlayColor}
              transparent
              opacity={overlayOpacity}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}
    </group>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function HexFloorGenerator({
  shape,
  center = { q: 0, r: 0 },
  width = 10,
  height = 10,
  radius = 5,
  includeHexes,
  defaultTerrain = "walkable",
  defaultVariant = "normal",
  hexOverrides = [],
  showEdgeGlow = true,
  enablePulse = true,
  showCircuitPatterns = false,
  glowIntensityMultiplier = 1,
  onHexClick,
  onHexHover,
  selectedHex,
  children,
}: HexFloorGeneratorProps) {
  const [hoveredHex, setHoveredHex] = useState<string | null>(null);

  // Generate grid hexes
  const hexes = useMemo(
    () =>
      generateGrid({
        shape,
        center,
        width,
        height,
        radius,
        includeHexes,
      }),
    [shape, center, width, height, radius, includeHexes]
  );

  // Build tile configs
  const configs = useMemo(
    () => buildTileConfigs(hexes, defaultTerrain, defaultVariant, hexOverrides),
    [hexes, defaultTerrain, defaultVariant, hexOverrides]
  );

  // Handle hex click
  const handleHexClick = useCallback(
    (coord: HexCoord, config: FloorTileConfig) => {
      onHexClick?.(coord, config);
    },
    [onHexClick]
  );

  // Handle hex hover
  const handleHexEnter = useCallback(
    (coord: HexCoord) => {
      const key = boardHexKey(coord);
      setHoveredHex(key);
      onHexHover?.(coord);
    },
    [onHexHover]
  );

  const handleHexLeave = useCallback(() => {
    setHoveredHex(null);
    onHexHover?.(null);
  }, [onHexHover]);

  return (
    <group>
      {/* Batched floor surfaces */}
      <BatchedFloorSurface hexes={hexes} configs={configs} />

      {/* Batched edge glow */}
      <BatchedEdgeGlow
        hexes={hexes}
        configs={configs}
        showEdgeGlow={showEdgeGlow}
        glowIntensityMultiplier={glowIntensityMultiplier}
      />

      {/* Interactive overlays */}
      <InteractiveOverlay
        hexes={hexes}
        configs={configs}
        hoveredHex={hoveredHex}
        selectedHex={selectedHex ?? null}
        onHexClick={handleHexClick}
        onHexEnter={handleHexEnter}
        onHexLeave={handleHexLeave}
      />

      {/* Children (entities, props, etc.) */}
      {children}
    </group>
  );
}

// ============================================================================
// Convenience Preset Generators
// ============================================================================

/** Create a small hub floor (5 hex radius) */
export function createSmallHubFloor(): HexFloorGeneratorConfig {
  return {
    shape: "hexagonal",
    radius: 5,
    defaultTerrain: "walkable",
    defaultVariant: "normal",
    showEdgeGlow: true,
    enablePulse: true,
    hexOverrides: [
      // Center hex is spawn point
      { coord: { q: 0, r: 0 }, terrain: "spawn", variant: "special" },
    ],
  };
}

/** Create a medium hub floor (8 hex radius) */
export function createMediumHubFloor(): HexFloorGeneratorConfig {
  return {
    shape: "hexagonal",
    radius: 8,
    defaultTerrain: "walkable",
    defaultVariant: "normal",
    showEdgeGlow: true,
    enablePulse: true,
    hexOverrides: [
      // Center spawn
      { coord: { q: 0, r: 0 }, terrain: "spawn", variant: "special" },
      // POI positions (cardinal directions)
      { coord: { q: 5, r: 0 }, terrain: "poi", variant: "special", showCircuitPattern: true },
      { coord: { q: -5, r: 0 }, terrain: "poi", variant: "special", showCircuitPattern: true },
      { coord: { q: 0, r: 5 }, terrain: "poi", variant: "special", showCircuitPattern: true },
      { coord: { q: 0, r: -5 }, terrain: "poi", variant: "special", showCircuitPattern: true },
    ],
  };
}

/** Create a large rectangular floor */
export function createRectangularFloor(
  width: number,
  height: number
): HexFloorGeneratorConfig {
  return {
    shape: "rectangular",
    width,
    height,
    defaultTerrain: "walkable",
    defaultVariant: "normal",
    showEdgeGlow: true,
    enablePulse: true,
  };
}

// ============================================================================
// Exports
// ============================================================================

export default HexFloorGenerator;
export { generateRectangularGrid, generateHexagonalGrid, generateCircularGrid };
