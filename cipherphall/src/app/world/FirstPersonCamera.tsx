/**
 * FirstPersonCamera - First-person view camera component
 *
 * Features:
 * - Camera positioned at player eye level
 * - Mouse movement directly controls look direction
 * - Pitch (vertical) and yaw (horizontal) control
 */

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type MutableRefObject } from "react";
import { Vector3, MathUtils } from "three";

const FP_CONFIG = {
  eyeHeight: 1.5, // Height above player position for eye level
  smoothing: 0.15, // Camera position lerp factor
  mouseSensitivity: 0.25, // Mouse look sensitivity (degrees per pixel)
  pitchMin: -85, // Max look down (degrees)
  pitchMax: 85, // Max look up (degrees)
};

type InputState = {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  rotateLeft: boolean;
  rotateRight: boolean;
};

type FirstPersonCameraProps = {
  mode: "world" | "terminal";
  playerPosition: MutableRefObject<Vector3>;
  cameraYaw: MutableRefObject<number>;
  inputState: MutableRefObject<InputState>;
};

const FirstPersonCamera = ({
  mode,
  playerPosition,
  cameraYaw,
}: FirstPersonCameraProps) => {
  const { camera, gl } = useThree();
  const pitch = useRef(0); // Vertical look angle in degrees
  const lastMousePos = useRef<{ x: number; y: number } | null>(null);

  // Set up mouse handler for direct mouse look
  useEffect(() => {
    if (mode !== "world") return;

    const canvas = gl.domElement;

    const onMouseMove = (event: MouseEvent) => {
      // Initialize last position on first move
      if (lastMousePos.current === null) {
        lastMousePos.current = { x: event.clientX, y: event.clientY };
        return;
      }

      const deltaX = event.clientX - lastMousePos.current.x;
      const deltaY = event.clientY - lastMousePos.current.y;
      lastMousePos.current = { x: event.clientX, y: event.clientY };

      // Update yaw (horizontal) and pitch (vertical) from mouse movement
      cameraYaw.current -= deltaX * FP_CONFIG.mouseSensitivity;
      pitch.current -= deltaY * FP_CONFIG.mouseSensitivity;

      // Clamp pitch to prevent flipping
      pitch.current = MathUtils.clamp(
        pitch.current,
        FP_CONFIG.pitchMin,
        FP_CONFIG.pitchMax
      );
    };

    const onMouseLeave = () => {
      // Reset last position when mouse leaves canvas
      lastMousePos.current = null;
    };

    const onMouseEnter = (event: MouseEvent) => {
      // Set position when mouse enters to avoid jump
      lastMousePos.current = { x: event.clientX, y: event.clientY };
    };

    // Add event listeners
    canvas.addEventListener("mousemove", onMouseMove);
    canvas.addEventListener("mouseleave", onMouseLeave);
    canvas.addEventListener("mouseenter", onMouseEnter);

    return () => {
      canvas.removeEventListener("mousemove", onMouseMove);
      canvas.removeEventListener("mouseleave", onMouseLeave);
      canvas.removeEventListener("mouseenter", onMouseEnter);
      lastMousePos.current = null;
    };
  }, [mode, gl, cameraYaw]);

  useFrame(() => {
    if (mode !== "world" && mode !== "terminal") {
      return;
    }

    // Camera position at player eye level
    const eyePosition = new Vector3(
      playerPosition.current.x,
      playerPosition.current.y + FP_CONFIG.eyeHeight,
      playerPosition.current.z
    );

    // Smooth camera position in-world, snap in terminal
    if (mode === "world") {
      camera.position.lerp(eyePosition, FP_CONFIG.smoothing);
    } else {
      camera.position.copy(eyePosition);
    }

    // Apply rotation from yaw and pitch
    // Euler order YXZ: first yaw (Y), then pitch (X)
    const yawRad = MathUtils.degToRad(cameraYaw.current);
    const pitchRad = MathUtils.degToRad(pitch.current);

    camera.rotation.order = "YXZ";
    camera.rotation.set(pitchRad, yawRad, 0);
  });

  return null;
};

export default FirstPersonCamera;
