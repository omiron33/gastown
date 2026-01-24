// src/app/cyberspace/scene/CyberNodeMesh.tsx
// 3D representation of cyberspace nodes

import { useRef, useState, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Html, Line } from "@react-three/drei";
import * as THREE from "three";
import type { CyberNode, NodeType, NodeState } from "../types";
import { NODE_COLORS } from "../types";

type CyberNodeMeshProps = {
  node: CyberNode;
  isSelected?: boolean;
  isHovered?: boolean;
  isTargetable?: boolean;
  isPlayerNode?: boolean;
  onClick?: () => void;
  onHover?: (hovering: boolean) => void;
};

// Node geometry by type
const NODE_GEOMETRIES: Record<NodeType, "box" | "octahedron" | "icosahedron" | "dodecahedron" | "tetrahedron" | "sphere"> = {
  entry: "octahedron",
  data: "box",
  security: "icosahedron",
  firewall: "tetrahedron",
  trap: "tetrahedron",
  relay: "sphere",
  core: "dodecahedron",
  backdoor: "octahedron",
  cache: "box",
  purge: "sphere",
};

const NODE_SCALES: Record<NodeType, number> = {
  entry: 0.8,
  data: 0.6,
  security: 0.7,
  firewall: 0.9,
  trap: 0.5,
  relay: 0.5,
  core: 1.2,
  backdoor: 0.7,
  cache: 0.6,
  purge: 0.6,
};

export function CyberNodeMesh({
  node,
  isSelected = false,
  isHovered = false,
  isTargetable = false,
  isPlayerNode = false,
  onClick,
  onHover,
}: CyberNodeMeshProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const [localHover, setLocalHover] = useState(false);

  const color = NODE_COLORS[node.type];
  const geometry = NODE_GEOMETRIES[node.type];
  const scale = NODE_SCALES[node.type];

  // Determine opacity based on state
  const opacity = useMemo(() => {
    switch (node.state) {
      case "hidden": return 0;
      case "revealed": return 0.3;
      case "locked": return 0.5;
      case "disabled": return 0.2;
      case "corrupted": return 0.6;
      default: return 1;
    }
  }, [node.state]);

  // Animation
  useFrame((state) => {
    if (!meshRef.current) return;

    // Rotate slowly
    meshRef.current.rotation.y += 0.005;
    meshRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;

    // Pulse when selected or targeted
    if (isSelected || isTargetable) {
      const pulse = Math.sin(state.clock.elapsedTime * 3) * 0.1 + 1;
      meshRef.current.scale.setScalar(scale * pulse);
    }

    // Glow effect
    if (glowRef.current) {
      const glowPulse = Math.sin(state.clock.elapsedTime * 2) * 0.3 + 1;
      glowRef.current.scale.setScalar(scale * 1.5 * glowPulse);
      (glowRef.current.material as THREE.MeshBasicMaterial).opacity =
        (isSelected ? 0.4 : isHovered || localHover ? 0.2 : 0.1) * opacity;
    }
  });

  const handlePointerOver = () => {
    setLocalHover(true);
    onHover?.(true);
  };

  const handlePointerOut = () => {
    setLocalHover(false);
    onHover?.(false);
  };

  if (node.state === "hidden") return null;

  const GeometryComponent = () => {
    switch (geometry) {
      case "box": return <boxGeometry args={[1, 1, 1]} />;
      case "octahedron": return <octahedronGeometry args={[0.7]} />;
      case "icosahedron": return <icosahedronGeometry args={[0.6]} />;
      case "dodecahedron": return <dodecahedronGeometry args={[0.6]} />;
      case "tetrahedron": return <tetrahedronGeometry args={[0.7]} />;
      case "sphere": return <sphereGeometry args={[0.5, 16, 16]} />;
    }
  };

  return (
    <group position={[node.position.x, node.position.y, node.position.z]}>
      {/* Main mesh */}
      <mesh
        ref={meshRef}
        scale={scale}
        onClick={onClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        <GeometryComponent />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isSelected ? 0.8 : isPlayerNode ? 0.6 : 0.3}
          transparent
          opacity={opacity}
          wireframe={node.state === "locked"}
        />
      </mesh>

      {/* Glow effect */}
      <mesh ref={glowRef} scale={scale * 1.5}>
        <GeometryComponent />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.1}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Selection ring */}
      {isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]}>
          <ringGeometry args={[0.8, 1, 32]} />
          <meshBasicMaterial color={color} transparent opacity={0.5} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Targetable indicator */}
      {isTargetable && !isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]}>
          <ringGeometry args={[0.6, 0.7, 32]} />
          <meshBasicMaterial color="#ffff00" transparent opacity={0.6} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Objective marker */}
      {node.isObjective && (
        <mesh position={[0, 1.5, 0]}>
          <octahedronGeometry args={[0.2]} />
          <meshBasicMaterial color="#ffd700" />
        </mesh>
      )}

      {/* Label on hover */}
      {(isHovered || localHover) && (
        <Html
          position={[0, 1.2, 0]}
          center
          style={{
            pointerEvents: "none",
            whiteSpace: "nowrap",
          }}
        >
          <div
            style={{
              background: "rgba(0, 0, 0, 0.8)",
              color: color,
              padding: "4px 8px",
              borderRadius: "4px",
              fontSize: "12px",
              border: `1px solid ${color}`,
              fontFamily: "monospace",
            }}
          >
            <div style={{ fontWeight: "bold" }}>{node.label || node.type.toUpperCase()}</div>
            <div style={{ opacity: 0.7, fontSize: "10px" }}>{node.state}</div>
            {node.dataValue && <div>Data: {node.dataValue}c</div>}
          </div>
        </Html>
      )}
    </group>
  );
}

// Connection line between nodes
type NodeConnectionLineProps = {
  from: THREE.Vector3;
  to: THREE.Vector3;
  isLocked?: boolean;
  isActive?: boolean;
  color?: string;
};

export function NodeConnectionLine({
  from,
  to,
  isLocked = false,
  isActive = false,
  color = "#00ffff",
}: NodeConnectionLineProps) {
  const lineRef = useRef<any>(null);

  useFrame((state) => {
    if (lineRef.current && isActive) {
      const material = lineRef.current.material;
      if (material && 'dashOffset' in material) {
        material.dashOffset = -state.clock.elapsedTime * 2;
      }
    }
  });

  return (
    <Line
      ref={lineRef}
      points={[from, to]}
      color={isLocked ? "#ff3333" : color}
      lineWidth={isActive ? 2 : 1}
      transparent
      opacity={isLocked ? 0.3 : 0.5}
      dashed={isLocked}
      dashSize={0.5}
      gapSize={0.3}
    />
  );
}
