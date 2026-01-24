import { useThree, useFrame } from "@react-three/fiber";
import { useGLTF, Html } from "@react-three/drei";
import React, { useEffect, useRef } from "react";
import { Group, Vector3, Quaternion, Euler, MathUtils } from "three";

const CYBERDECK_PATH = "/exported/glb/props/cyberdeck_frame.glb";

const CYBERDECK_CONFIG = {
  // Offset from camera in camera-local space
  // x: left/right, y: up/down, z: forward (negative = in front of camera)
  // Model is ~2.8 x 0.24 x 1.4 units, scaled to 0.25 = ~0.7 x 0.06 x 0.35
  offset: new Vector3(0, -0.05, -0.5),
  scale: 0.25,
  // Local rotation to orient the deck facing the user
  // Tilt up ~60 degrees so screen faces camera (model is flat/horizontal by default)
  localRotation: new Euler(MathUtils.degToRad(-60), Math.PI, 0),
};

type CyberdeckRigProps = {
  children?: React.ReactNode;
  visible?: boolean;
};

const CyberdeckRig = ({ children, visible = true }: CyberdeckRigProps) => {
  const { camera } = useThree();
  const rigRef = useRef<Group>(null);
  const screenRef = useRef<Group>(null);
  const gltf = useGLTF(CYBERDECK_PATH);

  // The GLB has multiple scenes - find the one with actual geometry
  // Scene 11 "Hub_Exterior" contains the cyberdeck mesh
  const cyberdeckScene = gltf.scenes?.find(s => s.name === "Hub_Exterior") ?? gltf.scene;

  // Disable frustum culling on all meshes
  useEffect(() => {
    if (!cyberdeckScene) return;
    cyberdeckScene.traverse((child) => {
      if (child.name === "UI_Decal") {
        child.visible = false;
      }
      child.frustumCulled = false;
    });
  }, [cyberdeckScene]);

  // Follow camera each frame
  useFrame(() => {
    if (!rigRef.current) return;

    // Get camera world position and quaternion
    const camPos = new Vector3();
    const camQuat = new Quaternion();
    camera.getWorldPosition(camPos);
    camera.getWorldQuaternion(camQuat);

    // Calculate offset position in world space
    const offset = CYBERDECK_CONFIG.offset.clone().applyQuaternion(camQuat);
    const targetPos = camPos.clone().add(offset);

    // Apply position
    rigRef.current.position.copy(targetPos);

    // Apply camera rotation + local tilt to face the user
    const localQuat = new Quaternion().setFromEuler(CYBERDECK_CONFIG.localRotation);
    const finalQuat = camQuat.clone().multiply(localQuat);
    rigRef.current.quaternion.copy(finalQuat);
  });

  if (!cyberdeckScene) {
    // Debug fallback - red box if GLB fails
    return (
      <group ref={rigRef} visible={visible}>
        <mesh>
          <boxGeometry args={[0.3, 0.2, 0.05]} />
          <meshBasicMaterial color="red" />
        </mesh>
      </group>
    );
  }

  return (
    <group ref={rigRef} visible={visible}>
      <primitive
        object={cyberdeckScene}
        scale={CYBERDECK_CONFIG.scale}
      />
      {/* Screen anchor for UI content */}
      <group ref={screenRef} position={[0, 0.05, 0.02]}>
        {children}
      </group>
    </group>
  );
};

useGLTF.preload(CYBERDECK_PATH);

export default CyberdeckRig;
