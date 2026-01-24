// src/app/world/boards/HexFloorTile.tsx
// Single cyberpunk hexagonal floor tile component for Card Hunter-style hub

import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

import { hexToWorld, HEX_SIZE } from "../../combat/grid/hexGrid";
import type { HexCoord } from "../../combat/types";
import {
  type FloorTerrainType,
  type FloorTileVariant,
  type FloorTileConfig,
  TERRAIN_MATERIALS,
  VARIANT_MODIFIERS,
  EDGE_GLOW_CONFIG,
  CIRCUIT_PATTERN_CONFIG,
  createTileMaterial,
  createEdgeGlowMaterial,
  getPulseOpacity,
} from "./floorMaterials";

// ============================================================================
// Types
// ============================================================================

export type HexFloorTileProps = {
  /** Hex coordinate */
  coord: HexCoord;

  /** Terrain type */
  terrain?: FloorTerrainType;

  /** Visual variant */
  variant?: FloorTileVariant;

  /** Elevation offset */
  elevation?: number;

  /** Enable edge glow */
  showEdgeGlow?: boolean;

  /** Custom glow intensity (0-1) */
  glowIntensity?: number;

  /** Enable pulse animation */
  enablePulse?: boolean;

  /** Custom pulse speed */
  pulseSpeed?: number;

  /** Show circuit pattern overlay */
  showCircuitPattern?: boolean;

  /** Override edge glow color */
  edgeGlowColor?: string;

  /** Click handler */
  onClick?: () => void;

  /** Hover handlers */
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;

  /** Whether tile is hovered */
  isHovered?: boolean;

  /** Whether tile is selected */
  isSelected?: boolean;
};

// ============================================================================
// Geometry Helpers
// ============================================================================

/** Create a hexagon shape (pointy-top orientation) */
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

/** Create edge glow ring geometry */
function createEdgeRingGeometry(
  outerSize: number,
  innerSize: number
): THREE.ShapeGeometry {
  const outerShape = createHexShape(outerSize);
  const innerPath = new THREE.Path();
  const innerCorners = getHexCorners(innerSize);

  innerPath.moveTo(innerCorners[0].x, innerCorners[0].z);
  for (let i = 1; i < 6; i++) {
    innerPath.lineTo(innerCorners[i].x, innerCorners[i].z);
  }
  innerPath.closePath();

  outerShape.holes.push(innerPath);

  return new THREE.ShapeGeometry(outerShape);
}

/** Create circuit pattern line geometry */
function createCircuitPatternGeometry(): THREE.BufferGeometry {
  const points: THREE.Vector3[] = [];
  const scale = CIRCUIT_PATTERN_CONFIG.scale * HEX_SIZE;

  // Simple circuit pattern: lines from center to edges
  const centerX = 0;
  const centerZ = 0;
  const corners = getHexCorners(scale * 0.8);

  // Radial lines from center
  for (let i = 0; i < 6; i += 2) {
    points.push(
      new THREE.Vector3(centerX, 0, centerZ),
      new THREE.Vector3(corners[i].x, 0, corners[i].z)
    );
  }

  // Inner hexagon ring
  const innerCorners = getHexCorners(scale * 0.4);
  for (let i = 0; i < 6; i++) {
    const c1 = innerCorners[i];
    const c2 = innerCorners[(i + 1) % 6];
    points.push(
      new THREE.Vector3(c1.x, 0, c1.z),
      new THREE.Vector3(c2.x, 0, c2.z)
    );
  }

  return new THREE.BufferGeometry().setFromPoints(points);
}

// ============================================================================
// Sub-Components
// ============================================================================

type TileSurfaceProps = {
  terrain: FloorTerrainType;
  variant: FloorTileVariant;
};

/** The main hexagonal tile surface */
function TileSurface({ terrain, variant }: TileSurfaceProps) {
  const geometry = useMemo(() => {
    const hexShape = createHexShape(HEX_SIZE * 0.98); // Slight gap between hexes
    const extrudeSettings = {
      depth: 0.08,
      bevelEnabled: false,
    };
    const geo = new THREE.ExtrudeGeometry(hexShape, extrudeSettings);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  const material = useMemo(
    () => createTileMaterial(terrain, variant),
    [terrain, variant]
  );

  return (
    <mesh geometry={geometry} material={material} receiveShadow castShadow />
  );
}

type EdgeGlowProps = {
  terrain: FloorTerrainType;
  variant: FloorTileVariant;
  intensity: number;
  enablePulse: boolean;
  pulseSpeed: number;
  overrideColor?: string;
};

/** Glowing edge ring around the hex */
function EdgeGlow({
  terrain,
  variant,
  intensity,
  enablePulse,
  pulseSpeed,
  overrideColor,
}: EdgeGlowProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const variantConfig = VARIANT_MODIFIERS[variant];
  const terrainConfig = TERRAIN_MATERIALS[terrain];

  // Create ring geometry (outer hex - inner hex = ring)
  const geometry = useMemo(() => {
    const outerSize = HEX_SIZE * 0.98;
    const innerSize = HEX_SIZE * 0.98 - EDGE_GLOW_CONFIG.lineWidth;
    return createEdgeRingGeometry(outerSize, innerSize);
  }, []);

  // Determine glow color
  const glowColor = overrideColor || variantConfig.edgeGlowColor || terrainConfig.glowColor;

  const material = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: EDGE_GLOW_CONFIG.baseOpacity * intensity * variantConfig.edgeGlowIntensity,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  }, [glowColor, intensity, variantConfig.edgeGlowIntensity]);

  // Pulse animation
  useFrame((state) => {
    if (!meshRef.current || !enablePulse) return;

    const mat = meshRef.current.material as THREE.MeshBasicMaterial;
    const baseOpacity = EDGE_GLOW_CONFIG.baseOpacity * intensity * variantConfig.edgeGlowIntensity;
    mat.opacity = getPulseOpacity(baseOpacity, state.clock.elapsedTime, pulseSpeed);
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      position={[0, EDGE_GLOW_CONFIG.heightOffset + 0.08, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
    />
  );
}

type CircuitPatternProps = {
  flowSpeed: number;
};

/** Animated circuit pattern overlay */
function CircuitPattern({ flowSpeed }: CircuitPatternProps) {
  const groupRef = useRef<THREE.Group>(null);

  const geometry = useMemo(() => createCircuitPatternGeometry(), []);

  // Animate circuit glow
  useFrame((state) => {
    if (!groupRef.current) return;
    // Subtle rotation animation
    groupRef.current.rotation.y =
      Math.sin(state.clock.elapsedTime * flowSpeed) * 0.02;
  });

  return (
    <group
      ref={groupRef}
      position={[0, CIRCUIT_PATTERN_CONFIG.heightOffset + 0.08, 0]}
    >
      <lineSegments geometry={geometry}>
        <lineBasicMaterial
          color={CIRCUIT_PATTERN_CONFIG.lineColor}
          transparent
          opacity={CIRCUIT_PATTERN_CONFIG.opacity}
          depthWrite={false}
        />
      </lineSegments>
    </group>
  );
}

type InteractionOverlayProps = {
  isHovered: boolean;
  isSelected: boolean;
  onClick?: () => void;
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
};

/** Invisible interaction mesh with hover/select highlights */
function InteractionOverlay({
  isHovered,
  isSelected,
  onClick,
  onPointerEnter,
  onPointerLeave,
}: InteractionOverlayProps) {
  const geometry = useMemo(() => {
    const hexShape = createHexShape(HEX_SIZE);
    const geo = new THREE.ShapeGeometry(hexShape);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  // Determine overlay color based on state
  const overlayColor = isSelected ? "#00ffff" : isHovered ? "#ffffff" : "#000000";
  const overlayOpacity = isSelected ? 0.3 : isHovered ? 0.15 : 0;

  return (
    <mesh
      geometry={geometry}
      position={[0, 0.12, 0]}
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
      <meshBasicMaterial
        color={overlayColor}
        transparent
        opacity={overlayOpacity}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export function HexFloorTile({
  coord,
  terrain = "walkable",
  variant = "normal",
  elevation = 0,
  showEdgeGlow = true,
  glowIntensity = 1,
  enablePulse = true,
  pulseSpeed,
  showCircuitPattern = false,
  edgeGlowColor,
  onClick,
  onPointerEnter,
  onPointerLeave,
  isHovered = false,
  isSelected = false,
}: HexFloorTileProps) {
  const variantConfig = VARIANT_MODIFIERS[variant];

  // Calculate world position from hex coord
  const position = useMemo(() => {
    const pos = hexToWorld(coord, elevation);
    return [pos.x, pos.y, pos.z] as const;
  }, [coord, elevation]);

  // Determine effective pulse speed
  const effectivePulseSpeed = pulseSpeed ?? variantConfig.pulseSpeed;
  const shouldPulse = enablePulse && variantConfig.pulseEnabled;

  return (
    <group position={position}>
      {/* Main tile surface */}
      <TileSurface terrain={terrain} variant={variant} />

      {/* Edge glow ring */}
      {showEdgeGlow && (
        <EdgeGlow
          terrain={terrain}
          variant={variant}
          intensity={glowIntensity}
          enablePulse={shouldPulse}
          pulseSpeed={effectivePulseSpeed}
          overrideColor={edgeGlowColor}
        />
      )}

      {/* Circuit pattern overlay */}
      {showCircuitPattern && (
        <CircuitPattern flowSpeed={CIRCUIT_PATTERN_CONFIG.flowSpeed} />
      )}

      {/* Interaction overlay (handles click/hover) */}
      <InteractionOverlay
        isHovered={isHovered}
        isSelected={isSelected}
        onClick={onClick}
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
      />
    </group>
  );
}

// ============================================================================
// Exports
// ============================================================================

export default HexFloorTile;
export type { FloorTerrainType, FloorTileVariant, FloorTileConfig };
