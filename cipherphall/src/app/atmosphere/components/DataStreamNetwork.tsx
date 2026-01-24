// src/app/atmosphere/components/DataStreamNetwork.tsx
// Visible data flows between network nodes

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import { useAtmosphereOptional } from "../AtmosphereContext";
import { DATA_STREAM_COLORS } from "../constants";
import type { DataStreamType } from "../types";

// ============================================================================
// Data Stream Network
// ============================================================================

type DataStreamNetworkProps = {
  nodePositions: Map<string, [number, number, number]>;
};

export function DataStreamNetwork({ nodePositions }: DataStreamNetworkProps) {
  const atmosphere = useAtmosphereOptional();

  if (!atmosphere || !atmosphere.state.effectSettings.dataStreams) {
    return null;
  }

  const { dataStreams } = atmosphere.state;

  return (
    <group>
      {dataStreams
        .filter((stream) => stream.active)
        .map((stream) => {
          const fromPos = nodePositions.get(stream.fromNodeId);
          const toPos = nodePositions.get(stream.toNodeId);

          if (!fromPos || !toPos) return null;

          return (
            <DataStreamLine
              key={stream.id}
              from={fromPos}
              to={toPos}
              type={stream.type}
              bandwidth={stream.bandwidth}
            />
          );
        })}
    </group>
  );
}

// ============================================================================
// Individual Data Stream Line
// ============================================================================

type DataStreamLineProps = {
  from: [number, number, number];
  to: [number, number, number];
  type: DataStreamType;
  bandwidth: number;
};

function DataStreamLine({ from, to, type, bandwidth }: DataStreamLineProps) {
  // Note: drei Line uses Line2 internally, we use any for ref typing
  const lineRef = useRef<any>(null);

  const color = DATA_STREAM_COLORS[type];

  // Create curved path between points
  const curve = useMemo(() => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const mid = new THREE.Vector3()
      .addVectors(start, end)
      .multiplyScalar(0.5);

    // Add height to middle point for arc
    mid.y += 2;

    return new THREE.QuadraticBezierCurve3(start, mid, end);
  }, [from, to]);

  const points = useMemo(() => curve.getPoints(30), [curve]);

  // Note: drei Line doesn't support dash animation in the same way as THREE.LineDashedMaterial
  // The flowing effect is handled by the DataPacket component instead

  return (
    <Line
      ref={lineRef}
      points={points}
      color={color}
      lineWidth={1 + bandwidth}
      dashed
      dashSize={0.3}
      gapSize={0.2}
      transparent
      opacity={0.6 + bandwidth * 0.3}
    />
  );
}

// ============================================================================
// Data Packet (animated sphere along stream)
// ============================================================================

type DataPacketProps = {
  from: [number, number, number];
  to: [number, number, number];
  type: DataStreamType;
  speed: number;
  onComplete?: () => void;
};

export function DataPacket({
  from,
  to,
  type,
  speed,
  onComplete,
}: DataPacketProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const progressRef = useRef(0);

  const color = DATA_STREAM_COLORS[type];

  // Create curved path
  const curve = useMemo(() => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const mid = new THREE.Vector3()
      .addVectors(start, end)
      .multiplyScalar(0.5);
    mid.y += 2;
    return new THREE.QuadraticBezierCurve3(start, mid, end);
  }, [from, to]);

  useFrame((_, delta) => {
    if (!meshRef.current) return;

    progressRef.current += delta * speed;

    if (progressRef.current >= 1) {
      progressRef.current = 0;
      onComplete?.();
    }

    const position = curve.getPoint(progressRef.current);
    meshRef.current.position.copy(position);
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[0.05, 8, 8]} />
      <meshBasicMaterial color={color} transparent opacity={0.9} />
    </mesh>
  );
}

// ============================================================================
// Data Node Indicator
// ============================================================================

type DataNodeIndicatorProps = {
  position: [number, number, number];
  type: DataStreamType;
  active: boolean;
};

export function DataNodeIndicator({
  position,
  type,
  active,
}: DataNodeIndicatorProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  const color = DATA_STREAM_COLORS[type];

  useFrame(({ clock }) => {
    if (!glowRef.current) return;

    // Pulsing glow effect
    const pulse = active ? 0.8 + Math.sin(clock.elapsedTime * 3) * 0.2 : 0.3;
    glowRef.current.scale.setScalar(pulse);
  });

  return (
    <group position={position}>
      {/* Core */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>

      {/* Glow */}
      <mesh ref={glowRef}>
        <sphereGeometry args={[0.15, 16, 16]} />
        <meshBasicMaterial color={color} transparent opacity={0.3} />
      </mesh>
    </group>
  );
}
