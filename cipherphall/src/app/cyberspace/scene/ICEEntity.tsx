// src/app/cyberspace/scene/ICEEntity.tsx
// 3D representation of ICE (Intrusion Countermeasures Electronics)

import { useRef, useState, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { ICEInstance, ICEType, ICETier } from "../types";

type ICEEntityProps = {
  ice: ICEInstance;
  isSelected?: boolean;
  isTargetable?: boolean;
  onClick?: () => void;
  onHover?: (hovering: boolean) => void;
};

// ICE colors by tier
const ICE_TIER_COLORS: Record<ICETier, string> = {
  sentry: "#ff6600",
  patrol: "#ff3333",
  hunter: "#ff0066",
  guardian: "#9900ff",
  apex: "#ff0000",
};

// ICE mesh types
const ICE_GEOMETRIES: Record<ICEType, "cone" | "cylinder" | "torus" | "torusKnot" | "capsule"> = {
  scanner: "cylinder",
  probe: "capsule",
  tracker: "cone",
  sentinel: "cylinder",
  firewall: "torus",
  traceDaemon: "torusKnot",
  blackIce: "cone",
  warden: "torusKnot",
};

export function ICEEntity({
  ice,
  isSelected = false,
  isTargetable = false,
  onClick,
  onHover,
}: ICEEntityProps) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const [localHover, setLocalHover] = useState(false);

  const color = ICE_TIER_COLORS[ice.tier];
  const geometry = ICE_GEOMETRIES[ice.type];
  const hpPercent = ice.currentHP / ice.maxHP;

  // Determine size based on tier
  const scale = useMemo(() => {
    switch (ice.tier) {
      case "sentry": return 0.5;
      case "patrol": return 0.6;
      case "hunter": return 0.7;
      case "guardian": return 0.8;
      case "apex": return 1.0;
    }
  }, [ice.tier]);

  // Animation
  useFrame((state) => {
    if (!groupRef.current) return;

    // Hover animation
    groupRef.current.position.y = ice.position.y + Math.sin(state.clock.elapsedTime * 2) * 0.1;

    // Rotation based on type
    if (meshRef.current) {
      if (ice.type === "tracker" || ice.type === "blackIce") {
        // Hunters spin faster
        meshRef.current.rotation.y += 0.02;
      } else if (ice.type === "traceDaemon" || ice.type === "warden") {
        // Torusknots rotate slowly
        meshRef.current.rotation.x += 0.01;
        meshRef.current.rotation.y += 0.005;
      } else {
        meshRef.current.rotation.y += 0.01;
      }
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

  if (!ice.isActive) return null;

  const GeometryComponent = () => {
    switch (geometry) {
      case "cone": return <coneGeometry args={[0.4, 0.8, 4]} />;
      case "cylinder": return <cylinderGeometry args={[0.3, 0.3, 0.6, 8]} />;
      case "torus": return <torusGeometry args={[0.3, 0.1, 8, 16]} />;
      case "torusKnot": return <torusKnotGeometry args={[0.3, 0.1, 64, 8]} />;
      case "capsule": return <capsuleGeometry args={[0.2, 0.4, 4, 8]} />;
    }
  };

  return (
    <group
      ref={groupRef}
      position={[ice.position.x, ice.position.y, ice.position.z]}
    >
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
          emissiveIntensity={isSelected ? 1 : ice.isAlerted ? 0.6 : 0.3}
          metalness={0.8}
          roughness={0.2}
        />
      </mesh>

      {/* Alert indicator */}
      {ice.isAlerted && (
        <pointLight
          color={color}
          intensity={0.5}
          distance={3}
          position={[0, 0.5, 0]}
        />
      )}

      {/* Stun indicator */}
      {ice.stunTurns > 0 && (
        <mesh position={[0, 0.8, 0]}>
          <ringGeometry args={[0.2, 0.25, 16]} />
          <meshBasicMaterial color="#00ffff" transparent opacity={0.8} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Shield indicator */}
      {ice.shieldAmount > 0 && (
        <mesh scale={scale * 1.4}>
          <sphereGeometry args={[0.6, 16, 16]} />
          <meshBasicMaterial
            color="#00ffff"
            transparent
            opacity={0.2}
            wireframe
          />
        </mesh>
      )}

      {/* Selection indicator */}
      {isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]}>
          <ringGeometry args={[0.5, 0.6, 32]} />
          <meshBasicMaterial color={color} transparent opacity={0.6} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Targetable indicator */}
      {isTargetable && !isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]}>
          <ringGeometry args={[0.4, 0.5, 32]} />
          <meshBasicMaterial color="#ffff00" transparent opacity={0.6} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* HP bar */}
      <group position={[0, 0.8, 0]}>
        {/* Background */}
        <mesh>
          <planeGeometry args={[0.8, 0.1]} />
          <meshBasicMaterial color="#333333" transparent opacity={0.8} />
        </mesh>
        {/* HP fill */}
        <mesh position={[(hpPercent - 1) * 0.4, 0, 0.01]}>
          <planeGeometry args={[0.8 * hpPercent, 0.08]} />
          <meshBasicMaterial
            color={hpPercent > 0.5 ? "#00ff00" : hpPercent > 0.25 ? "#ffff00" : "#ff0000"}
          />
        </mesh>
      </group>

      {/* Info popup on hover */}
      {(isSelected || localHover) && (
        <Html
          position={[0, 1.3, 0]}
          center
          style={{ pointerEvents: "none", whiteSpace: "nowrap" }}
        >
          <div
            style={{
              background: "rgba(0, 0, 0, 0.9)",
              color: color,
              padding: "8px 12px",
              borderRadius: "4px",
              fontSize: "12px",
              border: `1px solid ${color}`,
              fontFamily: "monospace",
              minWidth: "120px",
            }}
          >
            <div style={{ fontWeight: "bold", marginBottom: "4px" }}>
              {ice.type.toUpperCase()}
            </div>
            <div style={{ color: "#aaa", fontSize: "10px", marginBottom: "4px" }}>
              {ice.tier}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>HP:</span>
              <span>{ice.currentHP}/{ice.maxHP}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>DMG:</span>
              <span>{ice.damage}</span>
            </div>
            {ice.armor > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Armor:</span>
                <span>{ice.armor}</span>
              </div>
            )}
            {ice.stunTurns > 0 && (
              <div style={{ color: "#00ffff" }}>Stunned: {ice.stunTurns}</div>
            )}
          </div>
        </Html>
      )}
    </group>
  );
}
