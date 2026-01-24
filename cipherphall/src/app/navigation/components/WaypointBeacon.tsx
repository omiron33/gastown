// src/app/navigation/components/WaypointBeacon.tsx
// 3D waypoint beacon for R3F scene

import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import * as THREE from "three";
import { useNavigationOptional } from "../NavigationContext";
import { WAYPOINT_BEACON_HEIGHT, WAYPOINT_COLORS } from "../constants";

export function WaypointBeacon() {
  const nav = useNavigationOptional();
  const beamRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (beamRef.current) {
      // Pulse opacity
      const pulse = 0.3 + Math.sin(clock.elapsedTime * 2) * 0.2;
      (beamRef.current.material as THREE.MeshBasicMaterial).opacity = pulse;
    }
    if (ringRef.current) {
      // Rotate ring
      ringRef.current.rotation.y = clock.elapsedTime;
      // Pulse scale
      const scale = 1 + Math.sin(clock.elapsedTime * 3) * 0.1;
      ringRef.current.scale.setScalar(scale);
    }
  });

  if (!nav || !nav.state.activeWaypoint) {
    return null;
  }

  const { activeWaypoint, playerPosition } = nav.state;
  const color = WAYPOINT_COLORS[activeWaypoint.type];

  // Calculate distance
  const dx = activeWaypoint.position.x - playerPosition.x;
  const dz = activeWaypoint.position.z - playerPosition.z;
  const distance = Math.sqrt(dx * dx + dz * dz);

  return (
    <group position={[activeWaypoint.position.x, 0, activeWaypoint.position.z]}>
      {/* Vertical beam */}
      <mesh ref={beamRef} position={[0, WAYPOINT_BEACON_HEIGHT / 2, 0]}>
        <cylinderGeometry args={[0.1, 0.3, WAYPOINT_BEACON_HEIGHT, 8]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.4}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Base ring */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]}>
        <ringGeometry args={[0.8, 1.2, 32]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.6}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Label */}
      <Billboard position={[0, WAYPOINT_BEACON_HEIGHT + 2, 0]}>
        <Text
          fontSize={1}
          color={color}
          anchorX="center"
          anchorY="bottom"
          outlineWidth={0.05}
          outlineColor="#000000"
        >
          {activeWaypoint.label}
        </Text>
        <Text
          fontSize={0.6}
          color="#ffffff"
          anchorX="center"
          anchorY="top"
          position={[0, -0.5, 0]}
          outlineWidth={0.03}
          outlineColor="#000000"
        >
          {Math.round(distance)}m
        </Text>
      </Billboard>
    </group>
  );
}

// ============================================================================
// Quest Objective Markers
// ============================================================================

export function QuestObjectiveMarkers() {
  const nav = useNavigationOptional();

  if (!nav) return null;

  const { questObjectives, playerPosition } = nav.state;

  return (
    <group>
      {questObjectives.map((objective) => (
        <ObjectiveMarker
          key={objective.id}
          position={[objective.position.x, 0, objective.position.z]}
          label={objective.label}
          playerPosition={playerPosition}
        />
      ))}
    </group>
  );
}

type ObjectiveMarkerProps = {
  position: [number, number, number];
  label: string;
  playerPosition: { x: number; z: number };
};

function ObjectiveMarker({ position, label, playerPosition }: ObjectiveMarkerProps) {
  const markerRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (markerRef.current) {
      // Floating animation
      markerRef.current.position.y = 3 + Math.sin(clock.elapsedTime * 2) * 0.3;
    }
  });

  const dx = position[0] - playerPosition.x;
  const dz = position[2] - playerPosition.z;
  const distance = Math.sqrt(dx * dx + dz * dz);

  return (
    <group position={position}>
      <group ref={markerRef}>
        {/* Diamond marker */}
        <mesh rotation={[0, Math.PI / 4, 0]}>
          <octahedronGeometry args={[0.5]} />
          <meshBasicMaterial
            color="#fbbf24"
            transparent
            opacity={0.8}
          />
        </mesh>

        {/* Glow */}
        <mesh rotation={[0, Math.PI / 4, 0]}>
          <octahedronGeometry args={[0.7]} />
          <meshBasicMaterial
            color="#fbbf24"
            transparent
            opacity={0.3}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* Label */}
        <Billboard position={[0, 1.5, 0]}>
          <Text
            fontSize={0.5}
            color="#fbbf24"
            anchorX="center"
            anchorY="bottom"
            outlineWidth={0.03}
            outlineColor="#000000"
          >
            {label}
          </Text>
          <Text
            fontSize={0.35}
            color="#ffffff"
            anchorX="center"
            anchorY="top"
            position={[0, -0.3, 0]}
          >
            {Math.round(distance)}m
          </Text>
        </Billboard>
      </group>
    </group>
  );
}
