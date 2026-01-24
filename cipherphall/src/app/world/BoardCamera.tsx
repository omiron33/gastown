// src/app/world/BoardCamera.tsx
// Unified camera system for Card Hunter-style boards
// Supports isometric (tactical) and third-person (follow) modes with smooth transitions

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useCallback, useState } from "react";
import { Vector3, Quaternion, Euler, MathUtils } from "three";

// ============================================================================
// Configuration
// ============================================================================

export const CAMERA_CONFIG = {
  // Isometric mode settings
  iso: {
    pitchAngle: 45, // degrees from horizontal (classic isometric)
    yawAngle: 45,   // fixed NE direction
    distanceMin: 8,
    distanceMax: 30,
    defaultDistance: 15,
    edgeScrollThreshold: 50, // pixels from screen edge
    edgeScrollSpeed: 10,     // units per second
    keyPanSpeed: 12,         // units per second for arrow keys
    panSmoothing: 0.12,
    zoomSmoothing: 0.1,
  },

  // Third-person mode settings
  thirdPerson: {
    pitchAngle: 25,      // degrees from horizontal
    distanceMin: 3,
    distanceMax: 12,
    defaultDistance: 6,
    heightOffset: 1.5,   // camera height above player
    followSmoothing: 0.15,
    rotationSmoothing: 0.1,
    mouseSensitivity: 0.003,
    pitchMin: -60,
    pitchMax: 60,
  },

  // Transition settings
  transition: {
    duration: 0.5,  // seconds
    easing: "easeInOut",
  },

  // Toggle key
  toggleKey: "Tab",
} as const;

// ============================================================================
// Types
// ============================================================================

export type CameraMode = "isometric" | "thirdPerson";

export type BoardCameraProps = {
  /** Current camera mode */
  mode?: CameraMode;

  /** Whether camera is active (not in terminal mode) */
  active?: boolean;

  /** Target to follow (player position) */
  followTarget?: Vector3;

  /** Player facing direction (for third person) */
  targetFacing?: number;

  /** Camera bounds for panning */
  bounds?: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  } | null;

  /** Callback when camera mode changes */
  onModeChange?: (mode: CameraMode) => void;

  /** Whether to enable mode toggle via key */
  enableToggle?: boolean;
};

// ============================================================================
// Utilities
// ============================================================================

const degToRad = (degrees: number) => (degrees * Math.PI) / 180;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Ease in-out function for smooth transitions */
function easeInOut(t: number): number {
  return t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// ============================================================================
// Main Component
// ============================================================================

export function BoardCamera({
  mode: externalMode,
  active = true,
  followTarget,
  targetFacing = 0,
  bounds,
  onModeChange,
  enableToggle = true,
}: BoardCameraProps) {
  const { camera, gl, size } = useThree();

  // Camera mode state (internal or controlled)
  const [internalMode, setInternalMode] = useState<CameraMode>("isometric");
  const currentMode = externalMode ?? internalMode;

  // Transition state
  const transitionRef = useRef({
    active: false,
    progress: 0,
    fromPosition: new Vector3(),
    toPosition: new Vector3(),
    fromQuaternion: new Quaternion(),
    toQuaternion: new Quaternion(),
  });

  // Isometric state
  const isoState = useRef({
    distance: CAMERA_CONFIG.iso.defaultDistance as number,
    targetPosition: new Vector3(0, 0, 0),
    currentPosition: new Vector3(0, 0, 0),
    forward: new Vector3(),
    right: new Vector3(),
  });

  // Third-person state
  const tpState = useRef({
    distance: CAMERA_CONFIG.thirdPerson.defaultDistance as number,
    yaw: 0,
    pitch: degToRad(CAMERA_CONFIG.thirdPerson.pitchAngle),
    currentPosition: new Vector3(),
  });

  // Input state
  const inputState = useRef({
    mouseX: 0,
    mouseY: 0,
    mouseDeltaX: 0,
    mouseDeltaY: 0,
    keys: { up: false, down: false, left: false, right: false },
    pointerLocked: false,
  });

  // Initialize isometric direction vectors
  useEffect(() => {
    const yawRad = degToRad(CAMERA_CONFIG.iso.yawAngle);
    isoState.current.forward.set(-Math.sin(yawRad), 0, -Math.cos(yawRad)).normalize();
    isoState.current.right.set(Math.cos(yawRad), 0, -Math.sin(yawRad)).normalize();
  }, []);

  // Initialize position from follow target
  useEffect(() => {
    if (followTarget) {
      isoState.current.targetPosition.copy(followTarget);
      isoState.current.currentPosition.copy(followTarget);
      tpState.current.yaw = targetFacing;
    }
  }, [followTarget, targetFacing]);

  // Mode toggle handler
  const toggleMode = useCallback(() => {
    const newMode = currentMode === "isometric" ? "thirdPerson" : "isometric";

    // Start transition
    const trans = transitionRef.current;
    trans.active = true;
    trans.progress = 0;
    trans.fromPosition.copy(camera.position);
    trans.fromQuaternion.copy(camera.quaternion);

    // Update mode
    setInternalMode(newMode);
    onModeChange?.(newMode);
  }, [currentMode, camera, onModeChange]);

  // Key handlers
  useEffect(() => {
    const shouldIgnore = (event: KeyboardEvent) => {
      const target = event.target;
      if (!target || !(target instanceof HTMLElement)) return false;
      const tagName = target.tagName.toLowerCase();
      return tagName === "input" || tagName === "textarea" || tagName === "select" || target.isContentEditable;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (!active || shouldIgnore(event)) return;

      // Toggle mode
      if (enableToggle && event.code === CAMERA_CONFIG.toggleKey && !event.repeat) {
        event.preventDefault();
        toggleMode();
        return;
      }

      // Arrow keys for panning (isometric mode)
      if (currentMode === "isometric") {
        switch (event.code) {
          case "ArrowUp":
            event.preventDefault();
            inputState.current.keys.up = true;
            break;
          case "ArrowDown":
            event.preventDefault();
            inputState.current.keys.down = true;
            break;
          case "ArrowLeft":
            event.preventDefault();
            inputState.current.keys.left = true;
            break;
          case "ArrowRight":
            event.preventDefault();
            inputState.current.keys.right = true;
            break;
        }
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (!active || shouldIgnore(event)) return;

      switch (event.code) {
        case "ArrowUp":
          inputState.current.keys.up = false;
          break;
        case "ArrowDown":
          inputState.current.keys.down = false;
          break;
        case "ArrowLeft":
          inputState.current.keys.left = false;
          break;
        case "ArrowRight":
          inputState.current.keys.right = false;
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      inputState.current.keys = { up: false, down: false, left: false, right: false };
    };
  }, [active, currentMode, enableToggle, toggleMode]);

  // Mouse handlers
  useEffect(() => {
    const dom = gl.domElement;

    const onMouseMove = (event: MouseEvent) => {
      inputState.current.mouseX = event.clientX;
      inputState.current.mouseY = event.clientY;

      if (currentMode === "thirdPerson" && inputState.current.pointerLocked) {
        inputState.current.mouseDeltaX += event.movementX;
        inputState.current.mouseDeltaY += event.movementY;
      }
    };

    const onWheel = (event: WheelEvent) => {
      if (!active) return;
      event.preventDefault();

      const delta = event.deltaY * 0.01;

      if (currentMode === "isometric") {
        const config = CAMERA_CONFIG.iso;
        isoState.current.distance = clamp(
          isoState.current.distance + delta,
          config.distanceMin,
          config.distanceMax
        );
      } else {
        const config = CAMERA_CONFIG.thirdPerson;
        tpState.current.distance = clamp(
          tpState.current.distance + delta * 0.5,
          config.distanceMin,
          config.distanceMax
        );
      }
    };

    const onPointerLockChange = () => {
      inputState.current.pointerLocked = document.pointerLockElement === dom;
    };

    const onClick = () => {
      if (currentMode === "thirdPerson" && active && !inputState.current.pointerLocked) {
        dom.requestPointerLock?.();
      }
    };

    window.addEventListener("mousemove", onMouseMove);
    dom.addEventListener("wheel", onWheel, { passive: false });
    dom.addEventListener("click", onClick);
    document.addEventListener("pointerlockchange", onPointerLockChange);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      dom.removeEventListener("wheel", onWheel);
      dom.removeEventListener("click", onClick);
      document.removeEventListener("pointerlockchange", onPointerLockChange);
    };
  }, [gl, active, currentMode]);

  // Main update loop
  useFrame((_, delta) => {
    if (!active) return;

    const trans = transitionRef.current;

    // Handle transition animation
    if (trans.active) {
      trans.progress += delta / CAMERA_CONFIG.transition.duration;

      if (trans.progress >= 1) {
        trans.active = false;
        trans.progress = 1;
      }

      const t = easeInOut(clamp(trans.progress, 0, 1));

      // Calculate target position for current mode
      const targetPos = calculateTargetPosition(currentMode, followTarget);
      trans.toPosition.copy(targetPos.position);
      trans.toQuaternion.copy(targetPos.quaternion);

      // Interpolate
      camera.position.lerpVectors(trans.fromPosition, trans.toPosition, t);
      camera.quaternion.slerpQuaternions(trans.fromQuaternion, trans.toQuaternion, t);

      return;
    }

    // Normal mode updates
    if (currentMode === "isometric") {
      updateIsometricCamera(delta);
    } else {
      updateThirdPersonCamera(delta);
    }
  });

  // Isometric camera update
  function updateIsometricCamera(delta: number) {
    const config = CAMERA_CONFIG.iso;
    const state = isoState.current;
    const input = inputState.current;
    const { width, height } = size;

    // Edge scroll panning
    let edgePanX = 0;
    let edgePanZ = 0;

    if (input.mouseX < config.edgeScrollThreshold) edgePanX = -1;
    else if (input.mouseX > width - config.edgeScrollThreshold) edgePanX = 1;

    if (input.mouseY < config.edgeScrollThreshold) edgePanZ = -1;
    else if (input.mouseY > height - config.edgeScrollThreshold) edgePanZ = 1;

    // Key panning
    let keyPanX = 0;
    let keyPanZ = 0;

    if (input.keys.up) keyPanZ -= 1;
    if (input.keys.down) keyPanZ += 1;
    if (input.keys.left) keyPanX -= 1;
    if (input.keys.right) keyPanX += 1;

    // Combine inputs
    const hasKeyInput = keyPanX !== 0 || keyPanZ !== 0;
    const panX = hasKeyInput ? keyPanX : edgePanX;
    const panZ = hasKeyInput ? keyPanZ : edgePanZ;
    const speed = hasKeyInput ? config.keyPanSpeed : config.edgeScrollSpeed;

    if (panX !== 0 || panZ !== 0) {
      const panVelocity = new Vector3()
        .copy(state.right)
        .multiplyScalar(panX)
        .add(state.forward.clone().multiplyScalar(panZ))
        .normalize()
        .multiplyScalar(speed * delta);

      state.targetPosition.add(panVelocity);
    }

    // Follow target option
    if (followTarget) {
      state.targetPosition.lerp(followTarget, 0.05);
    }

    // Clamp to bounds
    if (bounds) {
      state.targetPosition.x = clamp(state.targetPosition.x, bounds.minX, bounds.maxX);
      state.targetPosition.z = clamp(state.targetPosition.z, bounds.minZ, bounds.maxZ);
    }

    // Smooth position
    state.currentPosition.lerp(state.targetPosition, config.panSmoothing);

    // Calculate camera position
    const pitchRad = degToRad(config.pitchAngle);
    const yawRad = degToRad(config.yawAngle);
    const distance = state.distance;

    const height_cam = distance * Math.sin(pitchRad);
    const horizontalDist = distance * Math.cos(pitchRad);

    const cameraOffset = new Vector3(
      Math.sin(yawRad) * horizontalDist,
      height_cam,
      Math.cos(yawRad) * horizontalDist
    );

    camera.position.copy(state.currentPosition).add(cameraOffset);
    camera.lookAt(state.currentPosition.x, 0.5, state.currentPosition.z);
  }

  // Third-person camera update
  function updateThirdPersonCamera(delta: number) {
    const config = CAMERA_CONFIG.thirdPerson;
    const state = tpState.current;
    const input = inputState.current;

    // Mouse look (only when pointer locked)
    if (input.pointerLocked) {
      state.yaw -= input.mouseDeltaX * config.mouseSensitivity;
      state.pitch -= input.mouseDeltaY * config.mouseSensitivity;
      state.pitch = clamp(
        state.pitch,
        degToRad(config.pitchMin),
        degToRad(config.pitchMax)
      );

      input.mouseDeltaX = 0;
      input.mouseDeltaY = 0;
    }

    // Target position
    const target = followTarget ?? new Vector3(0, 0, 0);

    // Calculate camera position behind and above target
    const distance = state.distance;
    const cameraOffset = new Vector3(
      Math.sin(state.yaw) * Math.cos(state.pitch) * distance,
      Math.sin(state.pitch) * distance + config.heightOffset,
      Math.cos(state.yaw) * Math.cos(state.pitch) * distance
    );

    const targetCameraPos = target.clone().add(cameraOffset);

    // Smooth camera movement
    state.currentPosition.lerp(targetCameraPos, config.followSmoothing);
    camera.position.copy(state.currentPosition);

    // Look at target (slightly above)
    camera.lookAt(target.x, target.y + 1, target.z);
  }

  // Calculate target position for transitions
  function calculateTargetPosition(mode: CameraMode, target?: Vector3) {
    const result = {
      position: new Vector3(),
      quaternion: new Quaternion(),
    };

    const lookTarget = target ?? new Vector3(0, 0, 0);

    if (mode === "isometric") {
      const config = CAMERA_CONFIG.iso;
      const pitchRad = degToRad(config.pitchAngle);
      const yawRad = degToRad(config.yawAngle);
      const distance = isoState.current.distance;

      const height = distance * Math.sin(pitchRad);
      const horizontalDist = distance * Math.cos(pitchRad);

      result.position.set(
        lookTarget.x + Math.sin(yawRad) * horizontalDist,
        height,
        lookTarget.z + Math.cos(yawRad) * horizontalDist
      );
    } else {
      const config = CAMERA_CONFIG.thirdPerson;
      const distance = tpState.current.distance;
      const yaw = tpState.current.yaw;
      const pitch = tpState.current.pitch;

      result.position.set(
        lookTarget.x + Math.sin(yaw) * Math.cos(pitch) * distance,
        lookTarget.y + Math.sin(pitch) * distance + config.heightOffset,
        lookTarget.z + Math.cos(yaw) * Math.cos(pitch) * distance
      );
    }

    // Calculate quaternion by looking at target
    const tempCamera = camera.clone();
    tempCamera.position.copy(result.position);
    tempCamera.lookAt(lookTarget.x, lookTarget.y + (mode === "thirdPerson" ? 1 : 0.5), lookTarget.z);
    result.quaternion.copy(tempCamera.quaternion);

    return result;
  }

  return null;
}

// ============================================================================
// Exports
// ============================================================================

export default BoardCamera;
