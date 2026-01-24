// src/app/combat/components/HexTile.tsx
// Hex tile 3D component for combat grid

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { HexCoord, HexType, CoverType } from "../types";
import { hexToWorld, HEX_SIZE } from "../grid/hexGrid";

type HexTileProps = {
  coord: HexCoord;
  type: HexType;
  coverType: CoverType;
  elevation?: number;
  isHighlighted?: boolean;
  isSelected?: boolean;
  isInRange?: boolean;
  isTargetable?: boolean;
  isHazard?: boolean;
  onClick?: () => void;
  onHover?: (hovering: boolean) => void;
};

// Hex colors by type
const HEX_COLORS: Record<HexType, string> = {
  clear: "#1a1a2e",
  difficult: "#2d2d44",
  blocked: "#4a1a1a",
  cover: "#1a3a2e",
  hazard: "#4a2a1a",
  objective: "#3a3a1a",
  interactable: "#1a2a4a",
};

const HIGHLIGHT_COLORS = {
  selected: "#00ffff",
  range: "#00ff00",
  targetable: "#ffff00",
  hazard: "#ff6600",
};

export function HexTile({
  coord,
  type,
  coverType,
  elevation = 0,
  isHighlighted = false,
  isSelected = false,
  isInRange = false,
  isTargetable = false,
  isHazard = false,
  onClick,
  onHover,
}: HexTileProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const position = useMemo(() => hexToWorld(coord, elevation), [coord, elevation]);

  // Create hex shape
  const hexShape = useMemo(() => {
    const shape = new THREE.Shape();
    const size = HEX_SIZE * 0.95; // Slightly smaller for gaps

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

  // Determine color
  const color = useMemo(() => {
    if (isSelected) return HIGHLIGHT_COLORS.selected;
    if (isTargetable) return HIGHLIGHT_COLORS.targetable;
    if (isHazard) return HIGHLIGHT_COLORS.hazard;
    if (isInRange) return HIGHLIGHT_COLORS.range;
    return HEX_COLORS[type];
  }, [type, isSelected, isInRange, isTargetable, isHazard]);

  // Opacity based on state
  const opacity = useMemo(() => {
    if (isSelected) return 0.6;
    if (isHighlighted || isInRange || isTargetable) return 0.4;
    return 0.2;
  }, [isHighlighted, isSelected, isInRange, isTargetable]);

  // Pulse animation for selected/targetable
  useFrame((state) => {
    if (!meshRef.current) return;

    if (isSelected || isTargetable) {
      const pulse = Math.sin(state.clock.elapsedTime * 3) * 0.1 + 0.9;
      meshRef.current.scale.setScalar(pulse);
    } else {
      meshRef.current.scale.setScalar(1);
    }
  });

  if (type === "blocked") return null;

  return (
    <group position={[position.x, position.y, position.z]}>
      {/* Hex base */}
      <mesh
        ref={meshRef}
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={onClick}
        onPointerOver={() => onHover?.(true)}
        onPointerOut={() => onHover?.(false)}
      >
        <shapeGeometry args={[hexShape]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={opacity}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Hex outline */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[HEX_SIZE * 0.9, HEX_SIZE * 0.95, 6]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={isHighlighted ? 0.8 : 0.3}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Cover indicator */}
      {coverType !== "none" && (
        <CoverIndicator type={coverType} />
      )}

      {/* Hazard particles */}
      {isHazard && (
        <HazardEffect />
      )}
    </group>
  );
}

// Cover indicator component
function CoverIndicator({ type }: { type: CoverType }) {
  const color = type === "half" ? "#00ff00" : type === "full" ? "#00aaff" : "#ffaa00";
  const height = type === "half" ? 0.3 : type === "full" ? 0.6 : 0.6;

  return (
    <mesh position={[0, height / 2, 0]}>
      <boxGeometry args={[0.1, height, 0.1]} />
      <meshBasicMaterial color={color} transparent opacity={0.6} />
    </mesh>
  );
}

// Hazard effect component
function HazardEffect() {
  const particleRef = useRef<THREE.Points>(null);

  useFrame((state) => {
    if (particleRef.current) {
      particleRef.current.rotation.y += 0.01;
      particleRef.current.position.y = Math.sin(state.clock.elapsedTime * 2) * 0.1 + 0.2;
    }
  });

  const particles = useMemo(() => {
    const positions = new Float32Array(30);
    for (let i = 0; i < 30; i += 3) {
      positions[i] = (Math.random() - 0.5) * 0.8;
      positions[i + 1] = Math.random() * 0.5;
      positions[i + 2] = (Math.random() - 0.5) * 0.8;
    }
    return positions;
  }, []);

  return (
    <points ref={particleRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={10}
          array={particles}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial size={0.05} color="#ff6600" transparent opacity={0.8} />
    </points>
  );
}
