// src/app/combat/components/MovementPreview.tsx
// Movement path preview line

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import type { HexCoord } from "../types";
import { hexToWorld } from "../grid/hexGrid";

type MovementPreviewProps = {
  path: HexCoord[];
  color?: string;
};

export function MovementPreview({
  path,
  color = "#00ff00",
}: MovementPreviewProps) {
  const lineRef = useRef<any>(null);

  // Convert path to 3D points
  const points = useMemo(() => {
    return path.map((coord) => {
      const pos = hexToWorld(coord);
      return new THREE.Vector3(pos.x, pos.y + 0.1, pos.z);
    });
  }, [path]);

  // Animate dash offset
  useFrame((state) => {
    if (lineRef.current?.material) {
      lineRef.current.material.dashOffset = -state.clock.elapsedTime * 2;
    }
  });

  if (points.length < 2) return null;

  return (
    <>
      {/* Path line */}
      <Line
        ref={lineRef}
        points={points}
        color={color}
        lineWidth={2}
        dashed
        dashSize={0.2}
        gapSize={0.1}
      />

      {/* Endpoint marker */}
      <group position={points[points.length - 1]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.2, 0.25, 32]} />
          <meshBasicMaterial color={color} transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Direction arrows along path */}
      {points.slice(0, -1).map((point, i) => {
        const nextPoint = points[i + 1];
        const midPoint = new THREE.Vector3().lerpVectors(point, nextPoint, 0.5);
        const direction = new THREE.Vector3().subVectors(nextPoint, point).normalize();
        const rotation = Math.atan2(direction.x, direction.z);

        return (
          <mesh
            key={i}
            position={midPoint}
            rotation={[-Math.PI / 2, rotation, 0]}
          >
            <coneGeometry args={[0.08, 0.15, 3]} />
            <meshBasicMaterial color={color} transparent opacity={0.6} />
          </mesh>
        );
      })}
    </>
  );
}

// Range indicator component
type RangeIndicatorProps = {
  hexes: HexCoord[];
  color?: string;
  opacity?: number;
};

export function RangeIndicator({
  hexes,
  color = "#ff0000",
  opacity = 0.2,
}: RangeIndicatorProps) {
  const points = useMemo(() => {
    return hexes.map((coord) => {
      const pos = hexToWorld(coord);
      return new THREE.Vector3(pos.x, pos.y + 0.05, pos.z);
    });
  }, [hexes]);

  return (
    <>
      {points.map((point, i) => (
        <mesh
          key={i}
          position={point}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <circleGeometry args={[0.4, 6]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={opacity}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </>
  );
}
