/**
 * IsometricCamera - RTS-style isometric camera component
 *
 * Features:
 * - Adjustable pitch angle (looking down at the scene)
 * - Rotatable yaw (middle mouse drag)
 * - WASD/Arrow key panning
 * - Mouse wheel zoom
 * - T key to reset view behind player
 */

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useImperativeHandle, forwardRef, type MutableRefObject } from "react";
import { Vector3 } from "three";

const ISO_CONFIG = {
  pitchAngle: 30, // degrees from horizontal — 3/4 perspective, closer to the action
  defaultYawAngle: 45, // default NE direction
  distanceMin: 4,
  distanceMax: 50,
  defaultDistance: 8, // zoomed-in 3/4 view by default
  keyPanSpeed: 12, // units per second for WASD/arrows
  panSmoothing: 0.12,
  zoomSmoothing: 0.1,
  rotateSpeed: 0.4, // degrees per pixel of mouse drag
  resetDistance: 8, // match default distance on reset
  resetPitch: 30, // match default pitch on reset
};

type IsometricCameraProps = {
  mode: "world" | "terminal";
  focusTarget?: MutableRefObject<Vector3>;
  cameraBounds?: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  } | null;
  /** Callback when camera yaw changes (in radians) */
  onYawChange?: (yawRadians: number) => void;
};

/** Imperative handle for external camera control */
export type IsometricCameraRef = {
  /** Smoothly pan camera to focus on a world position */
  focusOnPosition: (pos: { x: number; y: number; z: number }) => void;
};

const degToRad = (degrees: number) => (degrees * Math.PI) / 180;

const clampValue = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const IsometricCamera = forwardRef<IsometricCameraRef, IsometricCameraProps>(function IsometricCamera({
  mode,
  focusTarget,
  cameraBounds,
  onYawChange,
}, ref) {
  const { camera, gl, size } = useThree();

  // Camera state
  const distanceRef = useRef(ISO_CONFIG.defaultDistance);
  const yawAngleRef = useRef(ISO_CONFIG.defaultYawAngle);
  const pitchAngleRef = useRef(ISO_CONFIG.pitchAngle);
  const targetPosition = useRef(new Vector3(0, 0, 0)); // Where camera looks at
  const currentPosition = useRef(new Vector3(0, 0, 0)); // Current smoothed position
  const panVelocity = useRef(new Vector3(0, 0, 0));

  // Input state
  const keyPanState = useRef({
    up: false,
    down: false,
    left: false,
    right: false,
    rotateLeft: false,
    rotateRight: false,
  });
  const middleMouseDown = useRef(false);
  const lastMousePos = useRef({ x: 0, y: 0 });

  // Pre-computed direction vectors
  const isoForward = useRef(new Vector3());
  const isoRight = useRef(new Vector3());

  // Update direction vectors when yaw changes
  const updateDirectionVectors = () => {
    const yawRad = degToRad(yawAngleRef.current);
    isoForward.current.set(-Math.sin(yawRad), 0, -Math.cos(yawRad)).normalize();
    isoRight.current.set(Math.cos(yawRad), 0, -Math.sin(yawRad)).normalize();
  };

  // Initialize
  useEffect(() => {
    updateDirectionVectors();
  }, []);

  // Center camera on focus target initially
  useEffect(() => {
    if (focusTarget?.current) {
      targetPosition.current.copy(focusTarget.current);
      currentPosition.current.copy(focusTarget.current);
    }
  }, [focusTarget]);

  // Expose imperative focus method
  useImperativeHandle(ref, () => ({
    focusOnPosition: (pos: { x: number; y: number; z: number }) => {
      targetPosition.current.set(pos.x, 0, pos.z);
    },
  }));

  // Middle mouse drag for rotation
  useEffect(() => {
    const dom = gl.domElement;

    const onMouseDown = (event: MouseEvent) => {
      if (event.button === 1) { // Middle mouse
        event.preventDefault();
        middleMouseDown.current = true;
        lastMousePos.current = { x: event.clientX, y: event.clientY };
      }
    };

    const onMouseUp = (event: MouseEvent) => {
      if (event.button === 1) {
        middleMouseDown.current = false;
      }
    };

    const onMouseMove = (event: MouseEvent) => {
      if (middleMouseDown.current && mode === "world") {
        const deltaX = event.clientX - lastMousePos.current.x;
        lastMousePos.current = { x: event.clientX, y: event.clientY };

        // Rotate yaw based on horizontal mouse movement
        yawAngleRef.current += deltaX * ISO_CONFIG.rotateSpeed;
        // Keep yaw in 0-360 range
        yawAngleRef.current = ((yawAngleRef.current % 360) + 360) % 360;
        updateDirectionVectors();
        // Notify parent of yaw change (convert to radians)
        onYawChange?.(degToRad(yawAngleRef.current));
      }
    };

    const onContextMenu = (event: MouseEvent) => {
      // Prevent context menu on middle click
      if (middleMouseDown.current) {
        event.preventDefault();
      }
    };

    dom.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("mousemove", onMouseMove);
    dom.addEventListener("contextmenu", onContextMenu);

    return () => {
      dom.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("mousemove", onMouseMove);
      dom.removeEventListener("contextmenu", onContextMenu);
    };
  }, [gl, mode]);

  // Zoom handler
  useEffect(() => {
    const dom = gl.domElement;

    const onWheel = (event: WheelEvent) => {
      if (mode !== "world") return;
      event.preventDefault();

      const zoomDelta = event.deltaY * 0.02;
      const newDistance = clampValue(
        distanceRef.current + zoomDelta,
        ISO_CONFIG.distanceMin,
        ISO_CONFIG.distanceMax
      );
      distanceRef.current = newDistance;
    };

    dom.addEventListener("wheel", onWheel, { passive: false });
    return () => dom.removeEventListener("wheel", onWheel);
  }, [gl, mode]);

  // WASD and arrow key handlers + T for reset
  useEffect(() => {
    const shouldIgnoreTarget = (event: KeyboardEvent) => {
      const target = event.target;
      if (!target || !(target instanceof HTMLElement)) return false;
      const tagName = target.tagName.toLowerCase();
      return (
        tagName === "input" ||
        tagName === "textarea" ||
        tagName === "select" ||
        target.isContentEditable
      );
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (mode !== "world" || shouldIgnoreTarget(event)) return;
      if (event.repeat) return;

      switch (event.code) {
        case "KeyW":
          event.preventDefault();
          keyPanState.current.up = true;
          break;
        case "KeyS":
          event.preventDefault();
          keyPanState.current.down = true;
          break;
        case "KeyA":
          event.preventDefault();
          keyPanState.current.left = true;
          break;
        case "KeyD":
          event.preventDefault();
          keyPanState.current.right = true;
          break;
        case "KeyQ":
          event.preventDefault();
          keyPanState.current.rotateLeft = true;
          break;
        case "KeyE":
          event.preventDefault();
          keyPanState.current.rotateRight = true;
          break;
        case "KeyT":
          // Reset camera to default view behind player
          event.preventDefault();
          if (focusTarget?.current) {
            targetPosition.current.copy(focusTarget.current);
          }
          yawAngleRef.current = ISO_CONFIG.defaultYawAngle;
          pitchAngleRef.current = ISO_CONFIG.resetPitch;
          distanceRef.current = ISO_CONFIG.resetDistance;
          updateDirectionVectors();
          onYawChange?.(degToRad(yawAngleRef.current));
          break;
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (mode !== "world" || shouldIgnoreTarget(event)) return;

      switch (event.code) {
        case "KeyW":
          keyPanState.current.up = false;
          break;
        case "KeyS":
          keyPanState.current.down = false;
          break;
        case "KeyA":
          keyPanState.current.left = false;
          break;
        case "KeyD":
          keyPanState.current.right = false;
          break;
        case "KeyQ":
          keyPanState.current.rotateLeft = false;
          break;
        case "KeyE":
          keyPanState.current.rotateRight = false;
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      keyPanState.current = { up: false, down: false, left: false, right: false, rotateLeft: false, rotateRight: false };
    };
  }, [mode, focusTarget]);

  useFrame((_state, delta) => {
    if (mode !== "world") return;

    const keySpeed = ISO_CONFIG.keyPanSpeed;

    // Calculate pan from WASD/arrow keys
    let keyPanX = 0;
    let keyPanZ = 0;

    const keys = keyPanState.current;
    if (keys.up) keyPanZ += 1;
    if (keys.down) keyPanZ -= 1;
    if (keys.left) keyPanX -= 1;
    if (keys.right) keyPanX += 1;

    // Apply pan in camera-aligned directions
    if (keyPanX !== 0 || keyPanZ !== 0) {
      panVelocity.current
        .copy(isoRight.current)
        .multiplyScalar(keyPanX)
        .add(isoForward.current.clone().multiplyScalar(keyPanZ))
        .normalize()
        .multiplyScalar(keySpeed * delta);

      targetPosition.current.add(panVelocity.current);
    }

    // Apply Q/E rotation
    const rotateSpeed = 90; // degrees per second
    if (keys.rotateLeft) {
      yawAngleRef.current -= rotateSpeed * delta;
      yawAngleRef.current = ((yawAngleRef.current % 360) + 360) % 360;
      updateDirectionVectors();
      onYawChange?.(degToRad(yawAngleRef.current));
    }
    if (keys.rotateRight) {
      yawAngleRef.current += rotateSpeed * delta;
      yawAngleRef.current = ((yawAngleRef.current % 360) + 360) % 360;
      updateDirectionVectors();
      onYawChange?.(degToRad(yawAngleRef.current));
    }

    // Clamp target to bounds
    if (cameraBounds) {
      targetPosition.current.x = clampValue(
        targetPosition.current.x,
        cameraBounds.minX,
        cameraBounds.maxX
      );
      targetPosition.current.z = clampValue(
        targetPosition.current.z,
        cameraBounds.minZ,
        cameraBounds.maxZ
      );
    }

    // Smooth camera position
    currentPosition.current.lerp(targetPosition.current, ISO_CONFIG.panSmoothing);

    // Calculate camera position based on angles
    const pitchRad = degToRad(pitchAngleRef.current);
    const yawRad = degToRad(yawAngleRef.current);
    const distance = distanceRef.current;

    // Height based on pitch and distance
    const height_cam = distance * Math.sin(pitchRad);
    // Horizontal offset based on pitch and distance
    const horizontalDist = distance * Math.cos(pitchRad);

    // Position camera behind and above the target
    const cameraOffset = new Vector3(
      Math.sin(yawRad) * horizontalDist,
      height_cam,
      Math.cos(yawRad) * horizontalDist
    );

    camera.position
      .copy(currentPosition.current)
      .add(cameraOffset);

    // Look at the target position (ground level)
    camera.lookAt(
      currentPosition.current.x,
      0.5,
      currentPosition.current.z
    );
  });

  return null;
});

export default IsometricCamera;
