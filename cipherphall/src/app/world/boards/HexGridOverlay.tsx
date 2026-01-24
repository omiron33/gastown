// src/app/world/boards/HexGridOverlay.tsx
// Interactive hex grid overlay with highlighting for Card Hunter-style combat

import { useRef, useMemo, useState, useCallback } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import {
  BOARD_CONFIG,
  type HexGridOverlayProps,
  type HexHighlightMode,
  boardHexKey,
} from "./types";
import { hexToWorld, HEX_SIZE } from "../../combat/grid/hexGrid";
import type { HexCoord } from "../../combat/types";

// ============================================================================
// Highlight Colors & Config
// ============================================================================

const HIGHLIGHT_MATERIALS: Record<HexHighlightMode, { color: string; opacity: number; pulse: boolean }> = {
  none: { color: "#000000", opacity: 0, pulse: false },
  move: { color: "#00ff88", opacity: 0.35, pulse: false },
  attack: { color: "#ff3333", opacity: 0.4, pulse: true },
  ability: { color: "#ffaa00", opacity: 0.4, pulse: true },
  selected: { color: "#00ffff", opacity: 0.5, pulse: true },
  hover: { color: "#ffffff", opacity: 0.25, pulse: false },
  invalid: { color: "#ff0000", opacity: 0.3, pulse: true },
};

// ============================================================================
// Single Hex Highlight Component
// ============================================================================

type HexHighlightProps = {
  coord: HexCoord;
  mode: HexHighlightMode;
  elevation?: number;
  onClick?: () => void;
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
};

function HexHighlight({
  coord,
  mode,
  elevation = 0,
  onClick,
  onPointerEnter,
  onPointerLeave,
}: HexHighlightProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const config = HIGHLIGHT_MATERIALS[mode];

  const position = useMemo(() => {
    const pos = hexToWorld(coord, elevation);
    return [pos.x, pos.y + 0.03, pos.z] as const;
  }, [coord, elevation]);

  // Pulse animation for certain highlight modes
  useFrame((state) => {
    if (!meshRef.current || !config.pulse) return;

    const material = meshRef.current.material as THREE.MeshBasicMaterial;
    const pulse = Math.sin(state.clock.elapsedTime * 4) * 0.15 + 0.85;
    material.opacity = config.opacity * pulse;
  });

  if (mode === "none") return null;

  return (
    <mesh
      ref={meshRef}
      position={position}
      rotation={[-Math.PI / 2, 0, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      onPointerEnter={(e) => {
        e.stopPropagation();
        onPointerEnter?.();
      }}
      onPointerLeave={(e) => {
        e.stopPropagation();
        onPointerLeave?.();
      }}
    >
      <circleGeometry args={[HEX_SIZE * 0.9, 6]} />
      <meshBasicMaterial
        color={config.color}
        transparent
        opacity={config.opacity}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

// ============================================================================
// Hex Outline Component (for selected/hovered hex)
// ============================================================================

type HexOutlineProps = {
  coord: HexCoord;
  color: string;
  elevation?: number;
  lineWidth?: number;
};

function HexOutline({ coord, color, elevation = 0, lineWidth = 2 }: HexOutlineProps) {
  const position = useMemo(() => {
    const pos = hexToWorld(coord, elevation);
    return [pos.x, pos.y + 0.04, pos.z] as const;
  }, [coord, elevation]);

  const lineGeometry = useMemo(() => {
    const points: THREE.Vector3[] = [];
    const corners = getHexCorners(HEX_SIZE * 0.95);

    for (let i = 0; i <= 6; i++) {
      const corner = corners[i % 6];
      points.push(new THREE.Vector3(corner.x, 0, corner.z));
    }

    return new THREE.BufferGeometry().setFromPoints(points);
  }, []);

  return (
    <group position={position}>
      <lineLoop geometry={lineGeometry}>
        <lineBasicMaterial color={color} linewidth={lineWidth} />
      </lineLoop>
    </group>
  );
}

// ============================================================================
// Main Hex Grid Overlay Component
// ============================================================================

export function HexGridOverlay({
  hexes,
  highlights = new Map(),
  showGridLines = false,
  gridOpacity = BOARD_CONFIG.gridLineOpacity,
  heightOffset = 0.02,
  onHexClick,
  onHexHover,
}: HexGridOverlayProps) {
  const [hoveredHex, setHoveredHex] = useState<string | null>(null);

  // Handle hex click
  const handleHexClick = useCallback(
    (coord: HexCoord) => {
      onHexClick?.(coord);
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

  // Batch highlighted hexes by mode for efficient rendering
  const hexesByMode = useMemo(() => {
    const result = new Map<HexHighlightMode, HexCoord[]>();

    hexes.forEach((coord) => {
      const key = boardHexKey(coord);
      const mode = highlights.get(key) || "none";

      if (!result.has(mode)) {
        result.set(mode, []);
      }
      result.get(mode)!.push(coord);
    });

    return result;
  }, [hexes, highlights]);

  // Render grid lines if enabled
  const gridLinesGeometry = useMemo(() => {
    if (!showGridLines) return null;

    const points: THREE.Vector3[] = [];
    const corners = getHexCorners(HEX_SIZE);

    hexes.forEach((coord) => {
      const center = hexToWorld(coord, heightOffset);

      for (let i = 0; i < 6; i++) {
        const c1 = corners[i];
        const c2 = corners[(i + 1) % 6];
        points.push(
          new THREE.Vector3(center.x + c1.x, center.y, center.z + c1.z),
          new THREE.Vector3(center.x + c2.x, center.y, center.z + c2.z)
        );
      }
    });

    return new THREE.BufferGeometry().setFromPoints(points);
  }, [hexes, heightOffset, showGridLines]);

  return (
    <group>
      {/* Grid lines */}
      {gridLinesGeometry && (
        <lineSegments geometry={gridLinesGeometry}>
          <lineBasicMaterial
            color={BOARD_CONFIG.gridLineColor}
            transparent
            opacity={gridOpacity}
            depthWrite={false}
          />
        </lineSegments>
      )}

      {/* Highlighted hexes */}
      {Array.from(hexesByMode.entries()).map(([mode, coords]) =>
        mode !== "none" &&
        coords.map((coord) => {
          const key = boardHexKey(coord);
          const isHovered = hoveredHex === key;

          return (
            <HexHighlight
              key={key}
              coord={coord}
              mode={isHovered ? "hover" : mode}
              elevation={heightOffset}
              onClick={() => handleHexClick(coord)}
              onPointerEnter={() => handleHexEnter(coord)}
              onPointerLeave={handleHexLeave}
            />
          );
        })
      )}

      {/* Hover outline for current hex */}
      {hoveredHex && (
        <HexOutline
          coord={parseBoardHexKey(hoveredHex)}
          color={BOARD_CONFIG.highlightColors.hover}
          elevation={heightOffset}
        />
      )}
    </group>
  );
}

// ============================================================================
// Convenience Components
// ============================================================================

type MovementHighlightProps = {
  validMoves: HexCoord[];
  onHexClick?: (coord: HexCoord) => void;
  onHexHover?: (coord: HexCoord | null) => void;
};

/** Simplified component for movement highlighting */
export function MovementHighlight({
  validMoves,
  onHexClick,
  onHexHover,
}: MovementHighlightProps) {
  const highlights = useMemo(() => {
    const map = new Map<string, HexHighlightMode>();
    validMoves.forEach((coord) => {
      map.set(boardHexKey(coord), "move");
    });
    return map;
  }, [validMoves]);

  return (
    <HexGridOverlay
      hexes={validMoves}
      highlights={highlights}
      onHexClick={onHexClick}
      onHexHover={onHexHover}
    />
  );
}

type AttackHighlightProps = {
  validTargets: HexCoord[];
  onHexClick?: (coord: HexCoord) => void;
  onHexHover?: (coord: HexCoord | null) => void;
};

/** Simplified component for attack range highlighting */
export function AttackHighlight({
  validTargets,
  onHexClick,
  onHexHover,
}: AttackHighlightProps) {
  const highlights = useMemo(() => {
    const map = new Map<string, HexHighlightMode>();
    validTargets.forEach((coord) => {
      map.set(boardHexKey(coord), "attack");
    });
    return map;
  }, [validTargets]);

  return (
    <HexGridOverlay
      hexes={validTargets}
      highlights={highlights}
      onHexClick={onHexClick}
      onHexHover={onHexHover}
    />
  );
}

type SelectedHexProps = {
  coord: HexCoord | null;
};

/** Renders a selection indicator on a single hex */
export function SelectedHexIndicator({ coord }: SelectedHexProps) {
  if (!coord) return null;

  return (
    <group>
      <HexHighlight coord={coord} mode="selected" />
      <HexOutline
        coord={coord}
        color={BOARD_CONFIG.highlightColors.selected}
        lineWidth={3}
      />
    </group>
  );
}

// ============================================================================
// Utility Functions
// ============================================================================

/** Get hex corner positions (pointy-top orientation) */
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

/** Parse hex key back to coord */
function parseBoardHexKey(key: string): HexCoord {
  const [q, r] = key.split(",").map(Number);
  return { q, r };
}
