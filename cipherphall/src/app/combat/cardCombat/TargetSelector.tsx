// src/app/combat/cardCombat/TargetSelector.tsx
// Visual target selection overlay for card combat

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { HexCoord } from "../types";
import type { Card, CardType } from "../../cards/types";
import { hexToWorld, HEX_SIZE } from "../grid/hexGrid";

// ============================================================================
// Types
// ============================================================================

export type TargetSelectorProps = {
  /** Currently active card for targeting */
  targetingCard: Card | null;

  /** Valid hex targets for movement/positioning */
  validHexes: HexCoord[];

  /** Valid unit targets (IDs) */
  validUnitIds: string[];

  /** Currently hovered hex */
  hoveredHex: HexCoord | null;

  /** Movement path preview */
  movementPath: HexCoord[] | null;

  /** Attack range hexes (for visualization) */
  attackRangeHexes: HexCoord[];

  /** Whether selector is active */
  isActive: boolean;

  /** Hex click handler */
  onHexClick: (coord: HexCoord) => void;

  /** Hex hover handler */
  onHexHover: (coord: HexCoord | null) => void;
};

// ============================================================================
// Color Configuration
// ============================================================================

const TARGET_COLORS: Record<CardType, string> = {
  traverse: "#00aaff",   // Blue for movement
  strike: "#ff3333",     // Red for attacks
  deflect: "#00ff88",    // Green for blocks (shouldn't target)
  plating: "#8888ff",    // Purple for armor (self)
  hack: "#ff00ff",       // Magenta for hacks
  tech: "#ff8800",       // Orange for tech
  neural: "#ffff00",     // Yellow for neural
};

const SELECTION_COLOR = "#00ffff";
const HOVER_COLOR = "#ffffff";
const PATH_COLOR = "#00ff88";
const RANGE_COLOR = "#ff333340";

// ============================================================================
// Main Component
// ============================================================================

export function TargetSelector({
  targetingCard,
  validHexes,
  validUnitIds,
  hoveredHex,
  movementPath,
  attackRangeHexes,
  isActive,
  onHexClick,
  onHexHover,
}: TargetSelectorProps) {
  if (!isActive || !targetingCard) return null;

  const targetColor = TARGET_COLORS[targetingCard.type];

  return (
    <group name="target-selector">
      {/* Attack range visualization (background) */}
      {attackRangeHexes.map((coord) => (
        <RangeHex
          key={`range-${coord.q}-${coord.r}`}
          coord={coord}
          color={RANGE_COLOR}
        />
      ))}

      {/* Valid target hexes */}
      {validHexes.map((coord) => {
        const isHovered =
          hoveredHex && coord.q === hoveredHex.q && coord.r === hoveredHex.r;

        return (
          <TargetHex
            key={`target-${coord.q}-${coord.r}`}
            coord={coord}
            color={isHovered ? HOVER_COLOR : targetColor}
            isHovered={isHovered ?? false}
            onClick={() => onHexClick(coord)}
            onHover={(hovering) => onHexHover(hovering ? coord : null)}
          />
        );
      })}

      {/* Movement path preview */}
      {movementPath && movementPath.length > 1 && (
        <MovementPathPreview path={movementPath} />
      )}

      {/* Targeting instruction UI */}
      <TargetingInstruction
        cardType={targetingCard.type}
        cardName={targetingCard.name}
        validCount={validHexes.length + validUnitIds.length}
      />
    </group>
  );
}

// ============================================================================
// Sub-Components
// ============================================================================

/** Individual target hex with hover effects */
function TargetHex({
  coord,
  color,
  isHovered,
  onClick,
  onHover,
}: {
  coord: HexCoord;
  color: string;
  isHovered: boolean;
  onClick: () => void;
  onHover: (hovering: boolean) => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const worldPos = useMemo(() => hexToWorld(coord, 0), [coord]);

  // Hex shape
  const hexShape = useMemo(() => {
    const shape = new THREE.Shape();
    const size = HEX_SIZE * 0.9;

    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 6;
      const x = Math.cos(angle) * size;
      const y = Math.sin(angle) * size;
      if (i === 0) {
        shape.moveTo(x, y);
      } else {
        shape.lineTo(x, y);
      }
    }
    shape.closePath();
    return shape;
  }, []);

  // Pulse animation
  useFrame((state) => {
    if (!meshRef.current) return;

    const pulse = Math.sin(state.clock.elapsedTime * 4) * 0.15 + 0.85;
    const scale = isHovered ? 1.1 : pulse;
    meshRef.current.scale.setScalar(scale);
  });

  return (
    <group position={[worldPos.x, 0.05, worldPos.z]}>
      {/* Hex fill */}
      <mesh
        ref={meshRef}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(true);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          onHover(false);
        }}
      >
        <shapeGeometry args={[hexShape]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={isHovered ? 0.7 : 0.5}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Hex outline ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[HEX_SIZE * 0.85, HEX_SIZE * 0.92, 6]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={isHovered ? 1 : 0.8}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Center indicator */}
      {isHovered && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <circleGeometry args={[0.15, 16]} />
          <meshBasicMaterial
            color={SELECTION_COLOR}
            transparent
            opacity={0.9}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}
    </group>
  );
}

/** Range visualization hex (background) */
function RangeHex({ coord, color }: { coord: HexCoord; color: string }) {
  const worldPos = useMemo(() => hexToWorld(coord, 0), [coord]);

  const hexShape = useMemo(() => {
    const shape = new THREE.Shape();
    const size = HEX_SIZE * 0.92;

    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI / 3) * i - Math.PI / 6;
      const x = Math.cos(angle) * size;
      const y = Math.sin(angle) * size;
      if (i === 0) {
        shape.moveTo(x, y);
      } else {
        shape.lineTo(x, y);
      }
    }
    shape.closePath();
    return shape;
  }, []);

  return (
    <mesh
      position={[worldPos.x, 0.02, worldPos.z]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <shapeGeometry args={[hexShape]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0.2}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}

/** Movement path visualization */
function MovementPathPreview({ path }: { path: HexCoord[] }) {
  const groupRef = useRef<THREE.Group>(null);

  // Create path line geometry
  const linePoints = useMemo(() => {
    return path.map((coord) => {
      const worldPos = hexToWorld(coord, 0);
      return new THREE.Vector3(worldPos.x, 0.1, worldPos.z);
    });
  }, [path]);

  // Animate path dots
  useFrame((state) => {
    if (!groupRef.current) return;
    // Subtle pulse on path
    const pulse = Math.sin(state.clock.elapsedTime * 3) * 0.1 + 0.9;
    groupRef.current.scale.setScalar(pulse);
  });

  return (
    <group ref={groupRef}>
      {/* Path line */}
      <line>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={linePoints.length}
            array={Float32Array.from(linePoints.flatMap((p) => [p.x, p.y, p.z]))}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial color={PATH_COLOR} transparent opacity={0.8} linewidth={3} />
      </line>

      {/* Path dots */}
      {path.map((coord, i) => {
        const worldPos = hexToWorld(coord, 0);
        const isEnd = i === path.length - 1;

        return (
          <mesh
            key={`path-dot-${coord.q}-${coord.r}`}
            position={[worldPos.x, 0.12, worldPos.z]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <circleGeometry args={[isEnd ? 0.2 : 0.1, 16]} />
            <meshBasicMaterial
              color={isEnd ? SELECTION_COLOR : PATH_COLOR}
              transparent
              opacity={isEnd ? 1 : 0.7}
            />
          </mesh>
        );
      })}

      {/* End marker */}
      {path.length > 0 && (
        <EndMarker coord={path[path.length - 1]} />
      )}
    </group>
  );
}

/** End marker for movement destination */
function EndMarker({ coord }: { coord: HexCoord }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const worldPos = useMemo(() => hexToWorld(coord, 0), [coord]);

  useFrame((state) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.y = state.clock.elapsedTime * 2;
    meshRef.current.position.y = 0.2 + Math.sin(state.clock.elapsedTime * 3) * 0.05;
  });

  return (
    <mesh ref={meshRef} position={[worldPos.x, 0.2, worldPos.z]}>
      <octahedronGeometry args={[0.12]} />
      <meshBasicMaterial color={SELECTION_COLOR} transparent opacity={0.9} />
    </mesh>
  );
}

/** Targeting instruction overlay (HTML) */
function TargetingInstruction({
  cardType,
  cardName,
  validCount,
}: {
  cardType: CardType;
  cardName: string;
  validCount: number;
}) {
  const instructions: Record<CardType, string> = {
    traverse: "Select a hex to move to",
    strike: "Select a target to attack",
    deflect: "This card is reactive",
    plating: "This card is passive",
    hack: "Select a target to hack",
    tech: "Select where to deploy",
    neural: "Select a target to buff",
  };

  const color = TARGET_COLORS[cardType];
  const instruction = instructions[cardType] ?? "Select target";

  // This uses HTML for the instruction overlay
  // In actual implementation, this would be a 2D overlay
  return null; // Actual UI handled by CardCombatHUD
}

// ============================================================================
// Exports
// ============================================================================

export default TargetSelector;
