// src/app/world/boards/DioramaBoard.tsx
// Card Hunter-style tabletop diorama board renderer

import { useRef, useMemo, useEffect, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

import {
  BOARD_CONFIG,
  BOARD_THEME_COLORS,
  type BoardDefinition,
  type BoardState,
  type BoardHex,
  boardHexKey,
  createDefaultBoardHex,
} from "./types";
import { hexToWorld, HEX_SIZE, createHexGrid, hexKey } from "../../combat/grid/hexGrid";
import type { HexCoord } from "../../combat/types";

// ============================================================================
// Board Surface Component
// ============================================================================

type BoardSurfaceProps = {
  board: BoardDefinition;
  hexGrid: Map<string, BoardHex>;
};

/** Renders the flat board surface with hex-shaped tiles */
function BoardSurface({ board, hexGrid }: BoardSurfaceProps) {
  const colors = BOARD_THEME_COLORS[board.theme];

  // Create merged geometry for all floor hexes
  const floorGeometry = useMemo(() => {
    const hexShape = createHexShape(HEX_SIZE * 0.98); // Slight gap between hexes
    const extrudeSettings = {
      depth: 0.1,
      bevelEnabled: false,
    };

    const geometries: THREE.ExtrudeGeometry[] = [];

    hexGrid.forEach((hex) => {
      if (hex.type === "blocked") return;

      const pos = hexToWorld(hex.coord, hex.elevation);
      const geo = new THREE.ExtrudeGeometry(hexShape, extrudeSettings);
      geo.rotateX(-Math.PI / 2);
      geo.translate(pos.x, pos.y, pos.z);
      geometries.push(geo);
    });

    if (geometries.length === 0) {
      return new THREE.BufferGeometry();
    }

    return mergeGeometries(geometries);
  }, [hexGrid]);

  // Create geometry for blocked/wall hexes (taller)
  const blockedGeometry = useMemo(() => {
    const hexShape = createHexShape(HEX_SIZE * 0.98);
    const extrudeSettings = {
      depth: 0.5,
      bevelEnabled: false,
    };

    const geometries: THREE.ExtrudeGeometry[] = [];

    hexGrid.forEach((hex) => {
      if (hex.type !== "blocked") return;

      const pos = hexToWorld(hex.coord, hex.elevation);
      const geo = new THREE.ExtrudeGeometry(hexShape, extrudeSettings);
      geo.rotateX(-Math.PI / 2);
      geo.translate(pos.x, pos.y, pos.z);
      geometries.push(geo);
    });

    if (geometries.length === 0) {
      return new THREE.BufferGeometry();
    }

    return mergeGeometries(geometries);
  }, [hexGrid]);

  // Create geometry for cover hexes (medium height)
  const coverGeometry = useMemo(() => {
    const hexShape = createHexShape(HEX_SIZE * 0.6); // Smaller for cover
    const extrudeSettings = {
      depth: 0.35,
      bevelEnabled: false,
    };

    const geometries: THREE.ExtrudeGeometry[] = [];

    hexGrid.forEach((hex) => {
      if (hex.coverType === "none") return;

      const pos = hexToWorld(hex.coord, hex.elevation);
      const geo = new THREE.ExtrudeGeometry(hexShape, extrudeSettings);
      geo.rotateX(-Math.PI / 2);
      geo.translate(pos.x, pos.y + 0.1, pos.z);
      geometries.push(geo);
    });

    if (geometries.length === 0) {
      return new THREE.BufferGeometry();
    }

    return mergeGeometries(geometries);
  }, [hexGrid]);

  return (
    <group>
      {/* Floor tiles */}
      {floorGeometry.attributes.position && (
        <mesh geometry={floorGeometry} receiveShadow>
          <meshStandardMaterial
            color={colors.floor}
            roughness={0.8}
            metalness={0.1}
          />
        </mesh>
      )}

      {/* Blocked/wall tiles */}
      {blockedGeometry.attributes.position && (
        <mesh geometry={blockedGeometry} castShadow receiveShadow>
          <meshStandardMaterial
            color={colors.blocked}
            roughness={0.7}
            metalness={0.2}
          />
        </mesh>
      )}

      {/* Cover objects */}
      {coverGeometry.attributes.position && (
        <mesh geometry={coverGeometry} castShadow receiveShadow>
          <meshStandardMaterial
            color={colors.cover}
            roughness={0.6}
            metalness={0.3}
          />
        </mesh>
      )}
    </group>
  );
}

// ============================================================================
// Board Edge Component
// ============================================================================

type BoardEdgeProps = {
  board: BoardDefinition;
  bounds: BoardState["bounds"];
};

/** Renders the board edge (tabletop side) */
function BoardEdge({ board, bounds }: BoardEdgeProps) {
  const colors = BOARD_THEME_COLORS[board.theme];
  const { edgeThickness, edgeDropoff } = BOARD_CONFIG;

  const width = bounds.maxX - bounds.minX + edgeThickness * 2;
  const depth = bounds.maxZ - bounds.minZ + edgeThickness * 2;

  return (
    <group position={[bounds.centerX, -edgeDropoff / 2, bounds.centerZ]}>
      {/* Edge box */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width, edgeDropoff, depth]} />
        <meshStandardMaterial
          color={colors.edge}
          roughness={0.9}
          metalness={0.05}
        />
      </mesh>

      {/* Accent trim line around top edge */}
      <lineSegments position={[0, edgeDropoff / 2 + 0.01, 0]}>
        <edgesGeometry
          args={[new THREE.BoxGeometry(width - 0.02, 0.02, depth - 0.02)]}
        />
        <lineBasicMaterial color={colors.accent} linewidth={2} />
      </lineSegments>
    </group>
  );
}

// ============================================================================
// Board Lighting Component
// ============================================================================

type BoardLightingProps = {
  bounds: BoardState["bounds"];
};

/** Tabletop-style lighting setup */
function BoardLighting({ bounds }: BoardLightingProps) {
  const { ambientIntensity, directionalIntensity, shadowMapSize } = BOARD_CONFIG;

  // Position light above and to the side of board center
  const lightX = bounds.centerX + 5;
  const lightY = 10;
  const lightZ = bounds.centerZ - 5;

  // Calculate shadow camera bounds to cover board
  const shadowSize = Math.max(
    bounds.maxX - bounds.minX,
    bounds.maxZ - bounds.minZ
  ) * 0.8;

  return (
    <>
      {/* Ambient fill */}
      <ambientLight intensity={ambientIntensity} color="#ffffff" />

      {/* Main directional (sun/spotlight feel) */}
      <directionalLight
        position={[lightX, lightY, lightZ]}
        target-position={[bounds.centerX, 0, bounds.centerZ]}
        intensity={directionalIntensity}
        color="#fff8f0"
        castShadow
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-camera-near={0.5}
        shadow-camera-far={50}
        shadow-camera-left={-shadowSize}
        shadow-camera-right={shadowSize}
        shadow-camera-top={shadowSize}
        shadow-camera-bottom={-shadowSize}
        shadow-bias={-0.0005}
      />

      {/* Rim light from opposite side */}
      <directionalLight
        position={[bounds.centerX - 8, 6, bounds.centerZ + 8]}
        intensity={0.2}
        color="#8080ff"
      />
    </>
  );
}

// ============================================================================
// Void Background
// ============================================================================

function VoidBackground() {
  const { voidColor, voidFogDensity } = BOARD_CONFIG;
  const { scene } = useThree();

  useEffect(() => {
    scene.background = new THREE.Color(voidColor);
    scene.fog = new THREE.FogExp2(voidColor, voidFogDensity);

    return () => {
      scene.background = null;
      scene.fog = null;
    };
  }, [scene]);

  return null;
}

// ============================================================================
// Main DioramaBoard Component
// ============================================================================

export type DioramaBoardProps = {
  /** Board definition to render */
  board: BoardDefinition;

  /** Optional children (units, effects, etc.) */
  children?: React.ReactNode;

  /** Whether to show the hex grid overlay */
  showGrid?: boolean;

  /** Grid overlay opacity */
  gridOpacity?: number;

  /** Hex click handler */
  onHexClick?: (coord: HexCoord) => void;

  /** Hex hover handler */
  onHexHover?: (coord: HexCoord | null) => void;
};

export function DioramaBoard({
  board,
  children,
  showGrid = true,
  gridOpacity = BOARD_CONFIG.gridLineOpacity,
  onHexClick,
  onHexHover,
}: DioramaBoardProps) {
  const groupRef = useRef<THREE.Group>(null);

  // Build hex grid from definition
  const hexGrid = useMemo(() => {
    const grid = new Map<string, BoardHex>();

    // Create base grid
    const baseGrid = createHexGrid(board.gridWidth, board.gridHeight, "clear");

    // Convert to BoardHex and apply overrides
    baseGrid.forEach((tile, key) => {
      grid.set(key, {
        coord: tile.coord,
        type: tile.type,
        coverType: tile.coverType,
        elevation: tile.elevation,
        isDestructible: tile.isDestructible,
      });
    });

    // Apply hex overrides from board definition
    // IMPORTANT: Overrides can add NEW hexes beyond the base grid (for walls)
    board.hexOverrides.forEach((override) => {
      const key = boardHexKey(override.coord);
      grid.set(key, override);
    });

    return grid;
  }, [board]);

  // Calculate board bounds
  const bounds = useMemo(() => {
    let minX = Infinity,
      maxX = -Infinity,
      minZ = Infinity,
      maxZ = -Infinity;

    hexGrid.forEach((hex) => {
      const pos = hexToWorld(hex.coord, 0);
      minX = Math.min(minX, pos.x - HEX_SIZE);
      maxX = Math.max(maxX, pos.x + HEX_SIZE);
      minZ = Math.min(minZ, pos.z - HEX_SIZE);
      maxZ = Math.max(maxZ, pos.z + HEX_SIZE);
    });

    // Add padding
    const padding = BOARD_CONFIG.boundsPadding;
    minX -= padding;
    maxX += padding;
    minZ -= padding;
    maxZ += padding;

    return {
      minX,
      maxX,
      minZ,
      maxZ,
      centerX: (minX + maxX) / 2,
      centerZ: (minZ + maxZ) / 2,
    };
  }, [hexGrid]);

  // Create board state for children context
  const boardState: BoardState = useMemo(
    () => ({
      definition: board,
      hexGrid,
      bounds,
      highlights: {
        move: [],
        attack: [],
        ability: [],
        selected: null,
        hovered: null,
      },
    }),
    [board, hexGrid, bounds]
  );

  return (
    <group ref={groupRef}>
      {/* Void background */}
      <VoidBackground />

      {/* Board lighting */}
      <BoardLighting bounds={bounds} />

      {/* Board surface and edges */}
      <BoardSurface board={board} hexGrid={hexGrid} />
      <BoardEdge board={board} bounds={bounds} />

      {/* Grid overlay */}
      {showGrid && (
        <HexGridLines
          hexGrid={hexGrid}
          opacity={gridOpacity}
          onHexClick={onHexClick}
          onHexHover={onHexHover}
        />
      )}

      {/* Board contents (units, props, effects) */}
      {children}
    </group>
  );
}

// ============================================================================
// Hex Grid Lines Component
// ============================================================================

type HexGridLinesProps = {
  hexGrid: Map<string, BoardHex>;
  opacity: number;
  onHexClick?: (coord: HexCoord) => void;
  onHexHover?: (coord: HexCoord | null) => void;
};

function HexGridLines({
  hexGrid,
  opacity,
  onHexClick,
  onHexHover,
}: HexGridLinesProps) {
  const { gridLineColor } = BOARD_CONFIG;
  const [hoveredHex, setHoveredHex] = useState<string | null>(null);

  // Create line geometry for all hex outlines
  const linesGeometry = useMemo(() => {
    const points: THREE.Vector3[] = [];
    const hexCorners = getHexCorners(HEX_SIZE);

    hexGrid.forEach((hex) => {
      if (hex.type === "blocked") return;

      const center = hexToWorld(hex.coord, hex.elevation + 0.02);

      // Draw hex outline
      for (let i = 0; i < 6; i++) {
        const c1 = hexCorners[i];
        const c2 = hexCorners[(i + 1) % 6];
        points.push(
          new THREE.Vector3(center.x + c1.x, center.y, center.z + c1.z),
          new THREE.Vector3(center.x + c2.x, center.y, center.z + c2.z)
        );
      }
    });

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    return geometry;
  }, [hexGrid]);

  // Convert hexGrid to array for mapping
  const hexArray = useMemo(() => {
    const arr: BoardHex[] = [];
    hexGrid.forEach((hex) => {
      if (hex.type !== "blocked") {
        arr.push(hex);
      }
    });
    return arr;
  }, [hexGrid]);

  return (
    <group>
      {/* Grid lines */}
      <lineSegments geometry={linesGeometry}>
        <lineBasicMaterial
          color={gridLineColor}
          transparent
          opacity={opacity}
          depthWrite={false}
        />
      </lineSegments>

      {/* Clickable hex areas */}
      {hexArray.map((hex) => {
        const pos = hexToWorld(hex.coord, hex.elevation + 0.01);
        const key = boardHexKey(hex.coord);
        const isHovered = hoveredHex === key;

        return (
          <mesh
            key={key}
            position={[pos.x, pos.y, pos.z]}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onHexClick?.(hex.coord);
            }}
            onPointerEnter={(e) => {
              e.stopPropagation();
              setHoveredHex(key);
              onHexHover?.(hex.coord);
            }}
            onPointerLeave={(e) => {
              e.stopPropagation();
              setHoveredHex(null);
              onHexHover?.(null);
            }}
          >
            <circleGeometry args={[HEX_SIZE * 0.85, 6]} />
            <meshBasicMaterial
              color={isHovered ? "#00ffff" : hex.customColor || "#ffffff"}
              transparent
              opacity={isHovered ? 0.3 : 0.05}
              depthWrite={false}
            />
          </mesh>
        );
      })}
    </group>
  );
}

// ============================================================================
// Utility Functions
// ============================================================================

/** Create a hexagon shape for extrusion (pointy-top) */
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

/** Get hex corner positions (pointy-top orientation) */
function getHexCorners(size: number): Array<{ x: number; z: number }> {
  const corners: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6; // Start at top-right
    corners.push({
      x: size * Math.cos(angle),
      z: size * Math.sin(angle),
    });
  }
  return corners;
}

/** Merge multiple geometries into one */
function mergeGeometries(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (geometries.length === 0) {
    return new THREE.BufferGeometry();
  }

  if (geometries.length === 1) {
    return geometries[0];
  }

  // Calculate total vertex count
  let totalVertices = 0;
  geometries.forEach((geo) => {
    const pos = geo.getAttribute("position");
    if (pos) totalVertices += pos.count;
  });

  // Create merged arrays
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
// Exports
// ============================================================================

export { type BoardState };
