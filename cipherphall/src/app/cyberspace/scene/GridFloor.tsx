// src/app/cyberspace/scene/GridFloor.tsx
// Animated grid floor for cyberspace

import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

type GridFloorProps = {
  size?: number;
  divisions?: number;
  primaryColor?: string;
  secondaryColor?: string;
  pulseSpeed?: number;
};

export function GridFloor({
  size = 100,
  divisions = 50,
  primaryColor = "#00ffff",
  secondaryColor = "#003366",
  pulseSpeed = 0.5,
}: GridFloorProps) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const shaderMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPrimaryColor: { value: new THREE.Color(primaryColor) },
        uSecondaryColor: { value: new THREE.Color(secondaryColor) },
        uGridSize: { value: size / divisions },
        uPulseSpeed: { value: pulseSpeed },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vPosition;

        void main() {
          vUv = uv;
          vPosition = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uPrimaryColor;
        uniform vec3 uSecondaryColor;
        uniform float uGridSize;
        uniform float uPulseSpeed;

        varying vec2 vUv;
        varying vec3 vPosition;

        void main() {
          // Create grid pattern
          vec2 gridCoord = vPosition.xz / uGridSize;
          vec2 grid = abs(fract(gridCoord - 0.5) - 0.5) / fwidth(gridCoord);
          float line = min(grid.x, grid.y);

          // Create pulse effect from center
          float dist = length(vPosition.xz) * 0.05;
          float pulse = sin(dist - uTime * uPulseSpeed) * 0.5 + 0.5;

          // Mix colors based on grid and pulse
          float gridIntensity = 1.0 - min(line, 1.0);
          vec3 color = mix(uSecondaryColor, uPrimaryColor, gridIntensity * (0.3 + pulse * 0.7));

          // Fade out at edges
          float edgeFade = 1.0 - smoothstep(0.4, 0.5, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)) * 2.0);

          gl_FragColor = vec4(color, gridIntensity * edgeFade * 0.8);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
    });
  }, [primaryColor, secondaryColor, size, divisions, pulseSpeed]);

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
      <planeGeometry args={[size, size, 1, 1]} />
      <primitive object={shaderMaterial} ref={materialRef} attach="material" />
    </mesh>
  );
}

// Simpler fallback grid without shaders
export function SimpleGridFloor({
  size = 100,
  divisions = 50,
  color = "#00ffff",
}: {
  size?: number;
  divisions?: number;
  color?: string;
}) {
  return (
    <gridHelper
      args={[size, divisions, color, color]}
      position={[0, 0, 0]}
    />
  );
}
