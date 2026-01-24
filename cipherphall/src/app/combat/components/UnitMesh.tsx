// src/app/combat/components/UnitMesh.tsx
// Unit 3D representation in combat

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { CombatUnit } from "../types";
import { hexToWorld } from "../grid/hexGrid";

type UnitMeshProps = {
  unit: CombatUnit;
  isSelected?: boolean;
  isTargetable?: boolean;
  onClick?: () => void;
};

const UNIT_COLORS = {
  player: "#00ff88",
  ally: "#00aaff",
  enemy: "#ff3333",
  summon: "#ffaa00",
};

export function UnitMesh({
  unit,
  isSelected = false,
  isTargetable = false,
  onClick,
}: UnitMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);

  const position = useMemo(
    () => hexToWorld(unit.position),
    [unit.position]
  );

  const color = UNIT_COLORS[unit.unitType];
  const hpPercent = unit.currentHP / unit.maxHP;

  // Animation
  useFrame((state) => {
    if (!groupRef.current) return;

    // Hover animation
    groupRef.current.position.y = position.y + Math.sin(state.clock.elapsedTime * 2) * 0.05 + 0.5;

    // Pulse when selected
    if (meshRef.current && isSelected) {
      const scale = Math.sin(state.clock.elapsedTime * 4) * 0.05 + 1;
      meshRef.current.scale.setScalar(scale);
    }

    // Face camera (billboard effect for selection ring)
    groupRef.current.rotation.y = state.camera.rotation.y;
  });

  if (!unit.isAlive) return null;

  return (
    <group
      ref={groupRef}
      position={[position.x, position.y + 0.5, position.z]}
      rotation={[0, unit.facing, 0]}
    >
      {/* Main body */}
      <mesh ref={meshRef} onClick={onClick}>
        {unit.unitType === "player" ? (
          <capsuleGeometry args={[0.2, 0.4, 4, 8]} />
        ) : unit.unitType === "enemy" ? (
          <boxGeometry args={[0.4, 0.6, 0.4]} />
        ) : (
          <sphereGeometry args={[0.3, 16, 16]} />
        )}
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isSelected ? 0.5 : 0.2}
          metalness={0.5}
          roughness={0.5}
        />
      </mesh>

      {/* Selection ring */}
      {isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, 0]}>
          <ringGeometry args={[0.35, 0.4, 32]} />
          <meshBasicMaterial color={color} transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Targetable indicator */}
      {isTargetable && !isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, 0]}>
          <ringGeometry args={[0.3, 0.35, 32]} />
          <meshBasicMaterial color="#ffff00" transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* HP bar */}
      <group position={[0, 0.5, 0]}>
        {/* Background */}
        <mesh>
          <planeGeometry args={[0.5, 0.08]} />
          <meshBasicMaterial color="#222222" transparent opacity={0.8} />
        </mesh>
        {/* Fill */}
        <mesh position={[(hpPercent - 1) * 0.25, 0, 0.01]}>
          <planeGeometry args={[0.48 * hpPercent, 0.06]} />
          <meshBasicMaterial
            color={hpPercent > 0.5 ? "#00ff00" : hpPercent > 0.25 ? "#ffff00" : "#ff0000"}
          />
        </mesh>
      </group>

      {/* AP indicators */}
      <group position={[0, 0.6, 0]}>
        {Array.from({ length: unit.maxActionPoints }).map((_, i) => (
          <mesh
            key={i}
            position={[(i - (unit.maxActionPoints - 1) / 2) * 0.12, 0, 0]}
          >
            <circleGeometry args={[0.04, 16]} />
            <meshBasicMaterial
              color={i < unit.actionPoints ? "#00ffff" : "#333333"}
            />
          </mesh>
        ))}
      </group>

      {/* Overwatch indicator */}
      {unit.isInOverwatch && (
        <mesh position={[0, 0.75, 0]}>
          <octahedronGeometry args={[0.1]} />
          <meshBasicMaterial color="#ffff00" />
        </mesh>
      )}

      {/* Status effect indicators */}
      {unit.statusEffects.length > 0 && (
        <group position={[0.3, 0, 0]}>
          {unit.statusEffects.map((effect, i) => (
            <mesh key={effect.effect} position={[0, i * 0.15, 0]}>
              <sphereGeometry args={[0.05, 8, 8]} />
              <meshBasicMaterial
                color={
                  effect.effect === "stunned" ? "#ffff00" :
                  effect.effect === "burning" ? "#ff6600" :
                  effect.effect === "empDisabled" ? "#00ffff" :
                  "#ff00ff"
                }
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Name label on hover/select */}
      {isSelected && (
        <Html
          position={[0, 0.9, 0]}
          center
          style={{ pointerEvents: "none", whiteSpace: "nowrap" }}
        >
          <div
            style={{
              background: "rgba(0, 0, 0, 0.8)",
              color: color,
              padding: "4px 8px",
              borderRadius: "4px",
              fontSize: "12px",
              fontFamily: "monospace",
              border: `1px solid ${color}`,
            }}
          >
            <div style={{ fontWeight: "bold" }}>{unit.name}</div>
            <div style={{ fontSize: "10px", opacity: 0.8 }}>
              HP: {unit.currentHP}/{unit.maxHP}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}
