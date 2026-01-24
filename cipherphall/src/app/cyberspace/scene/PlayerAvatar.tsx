// src/app/cyberspace/scene/PlayerAvatar.tsx
// Player's avatar in cyberspace

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { CyberPlayer } from "../types";

type PlayerAvatarProps = {
  player: CyberPlayer;
  isMoving?: boolean;
  isAttacking?: boolean;
};

export function PlayerAvatar({
  player,
  isMoving = false,
  isAttacking = false,
}: PlayerAvatarProps) {
  const groupRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const shieldRef = useRef<THREE.Mesh>(null);

  // Calculate colors based on state
  const colors = useMemo(() => {
    const integrityPercent = player.integrity / player.maxIntegrity;
    return {
      core: integrityPercent > 0.5 ? "#00ff88" : integrityPercent > 0.25 ? "#ffff00" : "#ff3333",
      ring: "#00ffff",
      shield: "#00aaff",
    };
  }, [player.integrity, player.maxIntegrity]);

  useFrame((state) => {
    const time = state.clock.elapsedTime;

    // Core rotation and pulse
    if (coreRef.current) {
      coreRef.current.rotation.y += 0.02;
      coreRef.current.rotation.x = Math.sin(time * 0.5) * 0.2;

      // Pulse effect
      const pulse = Math.sin(time * 3) * 0.05 + 1;
      coreRef.current.scale.setScalar(isAttacking ? pulse * 1.2 : pulse);
    }

    // Orbit ring rotation
    if (ringRef.current) {
      ringRef.current.rotation.z += 0.03;
      ringRef.current.rotation.x = Math.PI / 3 + Math.sin(time) * 0.1;
    }

    // Shield visibility based on amount
    if (shieldRef.current) {
      const shieldVisible = player.shieldAmount > 0;
      shieldRef.current.visible = shieldVisible;
      if (shieldVisible) {
        shieldRef.current.rotation.y += 0.01;
        shieldRef.current.rotation.x += 0.005;
        (shieldRef.current.material as THREE.MeshBasicMaterial).opacity =
          Math.sin(time * 2) * 0.1 + 0.2;
      }
    }

    // Movement bob
    if (groupRef.current) {
      groupRef.current.position.y = player.position.y + (
        isMoving ? Math.sin(time * 10) * 0.1 : Math.sin(time * 2) * 0.05
      );
    }
  });

  return (
    <group
      ref={groupRef}
      position={[player.position.x, player.position.y, player.position.z]}
    >
      {/* Core - main body */}
      <mesh ref={coreRef}>
        <octahedronGeometry args={[0.4, 1]} />
        <meshStandardMaterial
          color={colors.core}
          emissive={colors.core}
          emissiveIntensity={0.5}
          metalness={0.7}
          roughness={0.3}
        />
      </mesh>

      {/* Inner glow */}
      <pointLight
        color={colors.core}
        intensity={0.5}
        distance={3}
      />

      {/* Orbiting ring */}
      <mesh ref={ringRef}>
        <torusGeometry args={[0.6, 0.03, 8, 32]} />
        <meshBasicMaterial color={colors.ring} transparent opacity={0.8} />
      </mesh>

      {/* Action points indicators */}
      <group>
        {Array.from({ length: player.maxActionPoints }).map((_, i) => {
          const angle = (i / player.maxActionPoints) * Math.PI * 2;
          const isActive = i < player.actionPoints;
          return (
            <mesh
              key={i}
              position={[
                Math.cos(angle) * 0.8,
                -0.3,
                Math.sin(angle) * 0.8,
              ]}
            >
              <sphereGeometry args={[0.05, 8, 8]} />
              <meshBasicMaterial
                color={isActive ? "#00ffff" : "#333333"}
                transparent
                opacity={isActive ? 1 : 0.5}
              />
            </mesh>
          );
        })}
      </group>

      {/* Shield effect */}
      <mesh ref={shieldRef} visible={player.shieldAmount > 0}>
        <icosahedronGeometry args={[0.8, 1]} />
        <meshBasicMaterial
          color={colors.shield}
          transparent
          opacity={0.2}
          wireframe
        />
      </mesh>

      {/* Ground shadow/marker */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, 0]}>
        <circleGeometry args={[0.5, 32]} />
        <meshBasicMaterial
          color={colors.core}
          transparent
          opacity={0.3}
        />
      </mesh>

      {/* Buff indicators */}
      {player.buffs.map((buff, i) => (
        <mesh
          key={buff.id}
          position={[0, 0.8 + i * 0.2, 0]}
        >
          <boxGeometry args={[0.1, 0.1, 0.1]} />
          <meshBasicMaterial color="#00ff00" />
        </mesh>
      ))}

      {/* Debuff indicators */}
      {player.debuffs.map((debuff, i) => (
        <mesh
          key={debuff.id}
          position={[0, -0.6 - i * 0.2, 0]}
        >
          <boxGeometry args={[0.1, 0.1, 0.1]} />
          <meshBasicMaterial color="#ff0000" />
        </mesh>
      ))}

      {/* Attack effect */}
      {isAttacking && (
        <mesh>
          <ringGeometry args={[0.5, 0.7, 6]} />
          <meshBasicMaterial color="#ff3333" transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

// Simplified player marker for minimap
export function PlayerMarker({
  position,
  rotation = 0,
  color = "#00ff88",
  size = 0.3,
}: {
  position: THREE.Vector3;
  rotation?: number;
  color?: string;
  size?: number;
}) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh>
        <coneGeometry args={[size * 0.5, size, 3]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}
