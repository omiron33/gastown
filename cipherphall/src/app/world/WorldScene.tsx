import { Canvas, type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { ACESFilmicToneMapping, SRGBColorSpace } from "three";
import { Clone, Grid, Html, Stats, Text, useGLTF, TransformControls } from "@react-three/drei";
import {
  Suspense,
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Ref,
  type ComponentProps,
  type MutableRefObject,
} from "react";
import { Vector3, PointLight, Group, Object3D } from "three";
import { AssetEntry } from "../assets/manifest";
import { loadAssetManifest, loadAssetsWithPoiMapping } from "../assets/assetLoader";
import { LootCrateView, ProgressionView, WorldEntityView, WorldLayoutView } from "../state/types";
import FallbackMesh, { type FallbackKind } from "./FallbackMesh";
import IsometricCamera from "./IsometricCamera";
import FirstPersonCamera from "./FirstPersonCamera";
import CyberdeckScreen from "./CyberdeckScreen";
import HubCyberdeckFrame from "./HubCyberdeckFrame";
import { HubBoardScene, type HubBoardSceneRef } from "./HubBoardScene";
import HubBoardHUD from "./HubBoardHUD";
import {
  StandeeEntity,
  PlayerStandee,
  NPCStandee,
  toEntityAnimState,
  facingFromDirection,
  type StandeeEntityRef,
  type EntityAnimationState,
} from "./StandeeEntity";
import {
  HexMovementController,
  type HexMovementControllerRef,
  type HexMovementControllerProps,
} from "./movement/HexMovementController";
import {
  createHubBounds,
  type HubGridBounds,
  type WASDDirection,
  type MovementEvent,
} from "./movement/types";
import { worldToHex, hexToWorld } from "../combat/grid/hexGrid";
import type { HexCoord, HexPosition } from "../combat/types";

// Feature flag for Card Hunter standee rendering (set to true to enable)
const USE_STANDEE_RENDERING = true;

// Feature flag for hex-based movement (only applies when USE_STANDEE_RENDERING is true)
const USE_HEX_MOVEMENT = true;

// Feature flag for Card Hunter-style diorama board (Phase 7)
// When true, uses DioramaBoard with hex grid instead of HubGridFloor/HubCityGeometry
const USE_DIORAMA_BOARD = true; // Set to true to enable Phase 7 hub board
import {
  HUB_GATES,
  HUB_NPCS,
  HUB_POIS,
  HUB_PORTALS,
  HUB_SCENE_PORTALS,
  InteractableDefinition,
  INTERIOR_POIS,
  INTERIOR_PORTALS,
  SceneId,
  TerminalAppId,
} from "./poi";

type WorldSceneProps = {
  layout: WorldLayoutView | null;
  progression: ProgressionView | null;
  mode: "world" | "terminal";
  lootCrates: LootCrateView[];
  onOpenTerminal: (terminalApp: TerminalAppId) => void;
  onPickupLoot: (crateId: string) => void;
  activeTerminalApp?: TerminalAppId | null;
  onCloseTerminal?: () => void;
  initialPlayerPosition?: { x: number; y: number; z: number } | null;
  onPlayerPositionChange?: (position: { x: number; y: number; z: number }) => void;
  restrictToMissionBoard?: boolean;
};

type WorldFrameDriverProps = {
  mode: "world" | "terminal";
  editModeEnabled: boolean;
  playerRef: MutableRefObject<Object3D | null>;
  playerPosition: MutableRefObject<Vector3>;
  playerTarget: MutableRefObject<Vector3 | null>;
  lastMoveDir: MutableRefObject<Vector3>;
  animationState: MutableRefObject<CharacterAnimState>;
  interactPulse: MutableRefObject<number>;
  inputState: MutableRefObject<InputState>;
  cameraYaw: MutableRefObject<number>;
  jumpQueued: MutableRefObject<boolean>;
  verticalVelocity: MutableRefObject<number>;
  baseHeight: number;
  positionDirty: MutableRefObject<boolean>;
  pendingActivation: MutableRefObject<string | null>;
  interactableMap: Map<string, InteractableDefinition>;
  colliders: ColliderRect[];
  playerRadius: number;
  clampToBounds: (position: Vector3) => Vector3;
  allowPositionPersist: boolean;
  onPlayerPositionChange?: (position: { x: number; y: number; z: number }) => void;
  onActivate: (entry: InteractableDefinition) => void;
};

const WorldFrameDriver = ({
  mode,
  editModeEnabled,
  playerRef,
  playerPosition,
  playerTarget,
  lastMoveDir,
  animationState,
  interactPulse,
  inputState,
  cameraYaw,
  jumpQueued,
  verticalVelocity,
  baseHeight,
  positionDirty,
  pendingActivation,
  interactableMap,
  colliders,
  playerRadius,
  clampToBounds,
  allowPositionPersist,
  onPlayerPositionChange,
  onActivate,
}: WorldFrameDriverProps) => {
  const tempMove = useRef(new Vector3());

  useFrame((_state, delta) => {
    if (!playerRef.current) {
      return;
    }
    // Skip all player movement when in edit mode
    if (editModeEnabled) {
      animationState.current = "idle";
      return;
    }
    const now = Date.now();
    const input = inputState.current;
    const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const moveZ = (input.forward ? 1 : 0) - (input.back ? 1 : 0);
    const hasKeyboardMove = mode === "world" && (moveX !== 0 || moveZ !== 0);

    if (mode === "world") {
      const grounded = playerPosition.current.y <= baseHeight + 0.001 && verticalVelocity.current <= 0;
      if (jumpQueued.current) {
        if (grounded) {
          verticalVelocity.current = 6.5;
        }
        jumpQueued.current = false;
      }
      if (!grounded || verticalVelocity.current > 0) {
        verticalVelocity.current += -18 * delta;
        playerPosition.current.y += verticalVelocity.current * delta;
        if (playerPosition.current.y <= baseHeight) {
          playerPosition.current.y = baseHeight;
          verticalVelocity.current = 0;
        }
      }
    }

    if (hasKeyboardMove) {
      // Compute movement directions from current camera yaw
      // W moves toward top of screen (into the scene relative to camera)
      // S moves toward bottom of screen (out of the scene)
      // A/D strafe along the camera's horizontal axis
      const [isoForward, isoRight] = computeMovementDirections(cameraYaw.current);
      tempMove.current
        .copy(isoForward)
        .multiplyScalar(moveZ)
        .addScaledVector(isoRight, moveX);
      if (tempMove.current.lengthSq() > 0.0001) {
        tempMove.current.normalize();
      }
      lastMoveDir.current.copy(tempMove.current);
      const speed = input.sprint ? 6.5 : 4.2;
      const step = tempMove.current.multiplyScalar(speed * delta);
      const next = moveWithCollisions(
        playerPosition.current,
        step,
        colliders,
        playerRadius
      );
      playerPosition.current.copy(next);
      clampToBounds(playerPosition.current);
      playerTarget.current = null;
      pendingActivation.current = null;
      positionDirty.current = true;
    }

    const target = playerTarget.current;
    if (target && mode === "world" && !hasKeyboardMove) {
      const direction = new Vector3().subVectors(target, playerPosition.current);
      direction.y = 0;
      const distance = direction.length();
      const stopRadius = 0.35;
      if (distance <= stopRadius) {
        playerTarget.current = null;
        if (positionDirty.current) {
          if (onPlayerPositionChange && allowPositionPersist) {
            onPlayerPositionChange({
              x: playerPosition.current.x,
              y: playerPosition.current.y,
              z: playerPosition.current.z,
            });
          }
          positionDirty.current = false;
        }
      } else {
        direction.normalize();
        lastMoveDir.current.copy(direction);
        const speed = 4.5;
        const step = Math.min(distance, speed * delta);
        const movement = direction.clone().multiplyScalar(step);
        const next = moveWithCollisions(
          playerPosition.current,
          movement,
          colliders,
          playerRadius
        );
        playerPosition.current.copy(next);
        clampToBounds(playerPosition.current);
        positionDirty.current = true;
      }
    }

    if (!hasKeyboardMove && !target && positionDirty.current) {
      if (onPlayerPositionChange && allowPositionPersist) {
        onPlayerPositionChange({
          x: playerPosition.current.x,
          y: playerPosition.current.y,
          z: playerPosition.current.z,
        });
      }
      positionDirty.current = false;
    }

    if (now - interactPulse.current < 700) {
      animationState.current = "interact";
    } else if (hasKeyboardMove) {
      animationState.current = input.sprint ? "run" : "walk";
    } else if (target && mode === "world") {
      const distance = playerTarget.current
        ? playerTarget.current.clone().setY(0).distanceTo(playerPosition.current.clone().setY(0))
        : 0;
      animationState.current = distance > 6 ? "run" : "walk";
    } else {
      animationState.current = "idle";
    }

    const pending = pendingActivation.current;
    if (pending) {
      const entry = interactableMap.get(pending);
      if (entry) {
        const approachDistance = playerPosition.current.distanceTo(
          new Vector3(entry.position[0], baseHeight, entry.position[2])
        );
        if (approachDistance <= entry.approachRadius) {
          pendingActivation.current = null;
          onActivate(entry);
        }
      } else {
        pendingActivation.current = null;
      }
    }

    playerRef.current.position.copy(playerPosition.current);
  });

  return null;
};

type FollowCameraProps = {
  mode: "world" | "terminal";
  playerPosition: MutableRefObject<Vector3>;
  cameraYaw: MutableRefObject<number>;
  inputState: MutableRefObject<InputState>;
  cameraBounds: MovementBounds | null;
};

const FollowCamera = ({
  mode,
  playerPosition,
  cameraYaw,
  inputState,
  cameraBounds,
}: FollowCameraProps) => {
  const { camera, gl } = useThree();
  const distanceRef = useRef(ISO_FOLLOW_CONFIG.distance);
  const tempDesired = useRef(new Vector3());
  const dragging = useRef(false);
  const lastPointer = useRef<{ x: number; y: number } | null>(null);

  // Compute camera offset direction from current yaw
  const computeOffsetDir = useCallback((yawDegrees: number) => {
    const pitchRad = ISO_FOLLOW_CONFIG.pitch * (Math.PI / 180);
    const yawRad = yawDegrees * (Math.PI / 180);
    const horizontalDist = Math.cos(pitchRad);
    return new Vector3(
      Math.sin(yawRad) * horizontalDist,
      Math.sin(pitchRad),
      Math.cos(yawRad) * horizontalDist
    ).normalize();
  }, []);

  useEffect(() => {
    const dom = gl.domElement;

    const onWheel = (event: WheelEvent) => {
      if (mode !== "world") {
        return;
      }
      event.preventDefault();
      const next = distanceRef.current + event.deltaY * 0.01;
      distanceRef.current = Math.min(
        ISO_FOLLOW_CONFIG.zoomMax,
        Math.max(ISO_FOLLOW_CONFIG.zoomMin, next)
      );
    };

    const onPointerDown = (event: PointerEvent) => {
      if (mode !== "world") {
        return;
      }
      // Left-click drag for rotation
      if (event.button !== 0) {
        return;
      }
      dragging.current = true;
      lastPointer.current = { x: event.clientX, y: event.clientY };
      if (dom.setPointerCapture) {
        dom.setPointerCapture(event.pointerId);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!dragging.current || !lastPointer.current) {
        return;
      }
      const deltaX = event.clientX - lastPointer.current.x;
      lastPointer.current = { x: event.clientX, y: event.clientY };

      // Rotate camera yaw based on horizontal drag
      cameraYaw.current -= deltaX * ISO_FOLLOW_CONFIG.dragRotateSpeed;
    };

    const onPointerUp = (event: PointerEvent) => {
      dragging.current = false;
      lastPointer.current = null;
      if (dom.releasePointerCapture) {
        dom.releasePointerCapture(event.pointerId);
      }
    };

    const onContextMenu = (event: MouseEvent) => {
      if (mode !== "world") {
        return;
      }
      event.preventDefault();
    };

    dom.addEventListener("wheel", onWheel, { passive: false });
    dom.addEventListener("pointerdown", onPointerDown);
    dom.addEventListener("pointermove", onPointerMove);
    dom.addEventListener("pointerup", onPointerUp);
    dom.addEventListener("pointerleave", onPointerUp);
    dom.addEventListener("contextmenu", onContextMenu);

    return () => {
      dom.removeEventListener("wheel", onWheel);
      dom.removeEventListener("pointerdown", onPointerDown);
      dom.removeEventListener("pointermove", onPointerMove);
      dom.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("pointerleave", onPointerUp);
      dom.removeEventListener("contextmenu", onContextMenu);
    };
  }, [gl, mode, cameraYaw]);

  useFrame((_, delta) => {
    if (mode !== "world") {
      return;
    }

    // Handle Q/E rotation
    const input = inputState.current;
    const rotateDir = (input.rotateRight ? 1 : 0) - (input.rotateLeft ? 1 : 0);
    if (rotateDir !== 0) {
      cameraYaw.current += rotateDir * ISO_FOLLOW_CONFIG.rotateSpeed * delta;
    }

    // Compute camera offset from current yaw
    const offsetDir = computeOffsetDir(cameraYaw.current);

    // Camera position = player + offset direction * distance
    tempDesired.current
      .copy(offsetDir)
      .multiplyScalar(distanceRef.current)
      .add(playerPosition.current);

    // Smooth camera movement
    camera.position.lerp(tempDesired.current, ISO_FOLLOW_CONFIG.smoothing);

    // Clamp to bounds
    if (cameraBounds) {
      camera.position.x = clampValue(
        camera.position.x,
        cameraBounds.minX,
        cameraBounds.maxX
      );
      camera.position.z = clampValue(
        camera.position.z,
        cameraBounds.minZ,
        cameraBounds.maxZ
      );
    }

    // Always look at player (slightly above feet)
    camera.lookAt(
      playerPosition.current.x,
      playerPosition.current.y + ISO_FOLLOW_CONFIG.heightOffset,
      playerPosition.current.z
    );
  });

  return null;
};

const MissionBoardBeacon = ({
  enabled,
  position,
}: {
  enabled: boolean;
  position: [number, number, number];
}) => {
  const groupRef = useRef<Group | null>(null);
  const lightRef = useRef<PointLight | null>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current) {
      return;
    }
    const t = clock.getElapsedTime();
    const bounce = Math.sin(t * 2.1) * 0.35;
    groupRef.current.position.set(position[0], 2.6 + bounce, position[2]);
    if (lightRef.current) {
      lightRef.current.intensity = enabled ? 1.4 : 0.8;
    }
  });

  return (
    <group ref={groupRef}>
      <pointLight
        ref={lightRef}
        color={enabled ? "#9be6ff" : "#6fb9d0"}
        intensity={enabled ? 1.4 : 0.8}
        distance={8}
        decay={2}
      />
      <mesh>
        <sphereGeometry args={[0.08, 16, 16]} />
        <meshStandardMaterial
          emissive={enabled ? "#9be6ff" : "#6fb9d0"}
          emissiveIntensity={1.6}
          color={enabled ? "#9be6ff" : "#6fb9d0"}
        />
      </mesh>
    </group>
  );
};

const markerColor = (entity: WorldEntityView) => {
  const markerType =
    typeof entity.state?.marker_type === "string"
      ? (entity.state.marker_type as string)
      : null;
  if (markerType === "hub_spawn") {
    return "#2a7b7c";
  }
  if (markerType === "quest") {
    return "#d9a25f";
  }
  switch (entity.activityTier) {
    case "high":
      return "#d96666";
    case "medium":
      return "#d9a25f";
    case "low":
      return "#7a8790";
    default:
      return "#8a8a8a";
  }
};

const entityScale = (entity: WorldEntityView) => {
  if (entity.type === "marker") {
    return 0.8;
  }
  if (entity.type === "npc") {
    return 0.6;
  }
  if (entity.type === "prop") {
    return 0.7;
  }
  return 1.2;
};

const resolveAssetScale = (entity: WorldEntityView, assets: AssetEntry[]) => {
  const category = entity.type === "marker" ? "marker" : entity.type;
  const match = assets.find((asset) => asset.category === category);
  return match?.scale ?? entityScale(entity);
};

const buildSceneEntities = (entities: WorldEntityView[], assets: AssetEntry[]) =>
  entities.map((entity) => ({
    ...entity,
    color: markerColor(entity),
    scale: resolveAssetScale(entity, assets),
  }));

const ASSET_ALIASES: Record<string, string> = {
  term_mission: "ast_096f8e4d", // qtr_cyberpunk_computer_a
  term_loadout: "ast_096f8e4d",
  term_city_scan: "ast_096f8e4d",
  term_ar_settings: "ast_096f8e4d",
  term_clinic: "ast_21da2a90",
  term_vendor: "ast_096f8e4d",
  term_agent_ops: "ast_096f8e4d",
  npc_runner: "ast_672c77d7", // npc_yard_runner_a
  npc_rook: "ast_fd06d351", // npc_rook_vance_a
  npc_lira: "ast_d24367d2", // npc_lira (from Tripo)
  npc_nullavatar: "ast_165d2551", // npc_null_avatar (from Tripo)
  gate_repo: "ast_c6bea7e9", // qtr_cyberpunk_door_a
  gate_hub: "ast_c6bea7e9",
  crate_reward: "ast_f279a0fe", // prop_data_cache_a
};

const DEFAULT_ASSET_BY_ENTITY: Record<WorldEntityView["type"], string | null> = {
  building: "ast_94376a12", // bld_hub_spire_a
  prop: "ast_f279a0fe", // prop_data_cache_a
  npc: "ast_53e87e9f", // npc_blocky_a
  marker: "ast_d6d1e140", // ice_sentry_a
  unknown: "ast_f279a0fe",
};

const DEFAULT_ASSET_BY_INTERACTABLE: Record<InteractableDefinition["kind"], string | null> = {
  terminal: "ast_096f8e4d", // qtr_cyberpunk_computer_a
  gate: "ast_c6bea7e9", // qtr_cyberpunk_door_a
  portal: "ast_c6bea7e9",
  loot: "ast_f279a0fe", // prop_data_cache_a
  npc: "ast_53e87e9f", // npc_blocky_a
};

const resolveAssetAlias = (assetId?: string | null) => {
  if (!assetId) {
    return null;
  }
  return ASSET_ALIASES[assetId] ?? assetId;
};

const readEntityAssetId = (entity: WorldEntityView) => {
  const state = entity.state ?? {};
  const candidate =
    typeof state.asset_id === "string"
      ? state.asset_id
      : typeof state.assetId === "string"
        ? state.assetId
        : typeof state.asset === "string"
          ? state.asset
          : typeof state.model === "string"
            ? state.model
            : typeof state.model_id === "string"
              ? state.model_id
              : typeof state.modelId === "string"
                ? state.modelId
                : null;
  return resolveAssetAlias(candidate);
};

const normalizeAssetPath = (path: string) => {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  // Strip leading slash if present to normalize
  let normalized = path.startsWith("/") ? path.slice(1) : path;
  // Strip "assets/" prefix since publicDir=assets serves at root
  if (normalized.startsWith("assets/")) {
    normalized = normalized.slice(7);
  }
  return `/${normalized}`;
};

const applyAssetScale = (
  scale: number | [number, number, number] | Vector3 | undefined,
  assetScale: number
): number | [number, number, number] | Vector3 => {
  if (scale === undefined) {
    return assetScale;
  }
  if (typeof scale === "number") {
    return scale * assetScale;
  }
  if (Array.isArray(scale)) {
    return [scale[0] * assetScale, scale[1] * assetScale, scale[2] * assetScale] as [
      number,
      number,
      number,
    ];
  }
  return scale.clone().multiplyScalar(assetScale);
};

const toScalarScale = (
  scale: number | [number, number, number] | Vector3 | undefined
): number | undefined => {
  if (scale === undefined) {
    return undefined;
  }
  if (typeof scale === "number") {
    return scale;
  }
  if (Array.isArray(scale)) {
    return Math.max(scale[0], scale[1], scale[2]);
  }
  return Math.max(scale.x, scale.y, scale.z);
};

type MovementBounds = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
};

type ColliderRect = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  label?: string;
};

type CharacterAnimState = "idle" | "walk" | "run" | "interact";

type CameraMode = "follow" | "isometric" | "firstperson";

type TransformMode = "translate" | "rotate" | "scale";

type EditableObjectData = {
  id: string;
  type: "building" | "npc" | "terminal" | "prop" | "light";
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number | [number, number, number];
  label: string;
};

type EditModeState = {
  enabled: boolean;
  selectedId: string | null;
  transformMode: TransformMode;
  objects: Map<string, EditableObjectData>;
  isDragging: boolean;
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

// Fixed 3/4 isometric camera configuration
const ISO_FOLLOW_CONFIG = {
  pitch: 45,           // Degrees from horizontal (looking down) - steeper for better view
  initialYaw: 45,      // Starting NE-facing direction (degrees)
  distance: 8,         // Distance from player (closer for cramped city)
  heightOffset: 0.3,   // Look at point above player feet (adjusted for smaller character)
  smoothing: 0.1,      // Camera position lerp factor
  zoomMin: 4,
  zoomMax: 25,
  rotateSpeed: 90,     // Degrees per second for Q/E rotation
  dragRotateSpeed: 0.3, // Degrees per pixel for mouse drag rotation
};

// Helper to compute movement directions from camera yaw angle
// Returns [forward, right] vectors for the given yaw in degrees
const computeMovementDirections = (yawDegrees: number): [Vector3, Vector3] => {
  const yawRad = yawDegrees * (Math.PI / 180);
  const forward = new Vector3(-Math.sin(yawRad), 0, -Math.cos(yawRad)).normalize();
  const right = new Vector3(Math.cos(yawRad), 0, -Math.sin(yawRad)).normalize();
  return [forward, right];
};

const clampValue = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const circleIntersectsRect = (x: number, z: number, radius: number, rect: ColliderRect) => {
  const closestX = clampValue(x, rect.minX, rect.maxX);
  const closestZ = clampValue(z, rect.minZ, rect.maxZ);
  const dx = x - closestX;
  const dz = z - closestZ;
  return dx * dx + dz * dz < radius * radius;
};

const moveWithCollisions = (
  position: Vector3,
  delta: Vector3,
  colliders: ColliderRect[],
  radius: number
) => {
  if (colliders.length === 0) {
    return position.clone().add(delta);
  }
  const next = position.clone();
  if (Math.abs(delta.x) > 0.0001) {
    next.x += delta.x;
    if (colliders.some((rect) => circleIntersectsRect(next.x, next.z, radius, rect))) {
      next.x = position.x;
    }
  }
  if (Math.abs(delta.z) > 0.0001) {
    next.z += delta.z;
    if (colliders.some((rect) => circleIntersectsRect(next.x, next.z, radius, rect))) {
      next.z = position.z;
    }
  }
  return next;
};

const sceneBounds: Record<SceneId, MovementBounds> = {
  // Hub floor is ~35 units across, so ±17.5 with small buffer
  hub: { minX: -18, maxX: 18, minZ: -18, maxZ: 18 },
  clinic_interior: { minX: -10, maxX: 10, minZ: -7.8, maxZ: 7.8 },
  vendor_interior: { minX: -10, maxX: 10, minZ: -7.8, maxZ: 7.8 },
  ops_interior: { minX: -12, maxX: 12, minZ: -9.8, maxZ: 9.8 },
  district_exterior: { minX: -15, maxX: 15, minZ: -15, maxZ: 15 },
  district_gate: { minX: -6, maxX: 6, minZ: -5, maxZ: 5 },
  yard_outskirts: { minX: -12, maxX: 12, minZ: -9, maxZ: 9 },
  relay_spire: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
  relay_site: { minX: -5, maxX: 5, minZ: -4, maxZ: 4 },
  shard_caches: { minX: -9, maxX: 9, minZ: -7, maxZ: 7 },
  courier_cache: { minX: -7, maxX: 7, minZ: -5, maxZ: 5 },
  safehouse_interior: { minX: -5, maxX: 5, minZ: -4, maxZ: 4 },
  corridor: { minX: -4, maxX: 4, minZ: -6, maxZ: 6 },
  ether_seam: { minX: -7, maxX: 7, minZ: -7, maxZ: 7 },
  ether_vault: { minX: -6, maxX: 6, minZ: -6, maxZ: 6 },
  ether_icewall: { minX: -8, maxX: 8, minZ: -5, maxZ: 5 },
  ether_backdoor: { minX: -5, maxX: 5, minZ: -5, maxZ: 5 },
  corp_telemetry: { minX: -6, maxX: 6, minZ: -5, maxZ: 5 },
  exfil_zone: { minX: -8, maxX: 8, minZ: -6, maxZ: 6 },
};

// Building facade dimensions - sized for first-person walkable buildings
const HUB_FACADE_DIMENSIONS = { width: 12, depth: 8, offsetZ: 4 };

const HUB_BUILDING_FOOTPRINTS: Record<string, { width: number; depth: number }> = {
  bld_hub_spire_a: { width: 10.5, depth: 10.5 },
  bld_hub_clinic_a: { width: 7.5, depth: 7.5 },
  bld_hub_vendor_a: { width: 6.5, depth: 6.5 },
  bld_hub_ops_a: { width: 9.5, depth: 7.5 },
};

const HUB_PROP_COLLIDERS = [
  { centerX: 9, centerZ: -4, width: 1.4, depth: 1.0, label: "hub_prop_vending" },
];

const buildHubColliders = (): ColliderRect[] => {
  const { width, depth, offsetZ } = HUB_FACADE_DIMENSIONS;
  const halfW = width / 2;
  const halfD = depth / 2;
  const facadeColliders = HUB_PORTALS.map((portal) => ({
    minX: portal.position[0] - halfW,
    maxX: portal.position[0] + halfW,
    minZ: portal.position[2] + offsetZ - halfD,
    maxZ: portal.position[2] + offsetZ + halfD,
    label: `hub_facade_${portal.id}`,
  }));
  const buildingColliders = HUB_BUILDINGS.map((building) => {
    const footprint =
      HUB_BUILDING_FOOTPRINTS[building.id] ?? {
        width: (typeof building.scale === "number" ? building.scale : 10) * 0.6,
        depth: (typeof building.scale === "number" ? building.scale : 10) * 0.6,
      };
    const bHalfW = footprint.width / 2;
    const bHalfD = footprint.depth / 2;
    return {
      minX: building.position[0] - bHalfW,
      maxX: building.position[0] + bHalfW,
      minZ: building.position[2] - bHalfD,
      maxZ: building.position[2] + bHalfD,
      label: `hub_building_${building.id}`,
    };
  });
  const propColliders = HUB_PROP_COLLIDERS.map((prop) => ({
    minX: prop.centerX - prop.width / 2,
    maxX: prop.centerX + prop.width / 2,
    minZ: prop.centerZ - prop.depth / 2,
    maxZ: prop.centerZ + prop.depth / 2,
    label: prop.label,
  }));
  return [...facadeColliders, ...buildingColliders, ...propColliders];
};

const buildInteriorColliders = (scene: SceneId): ColliderRect[] => {
  const config = interiorConfigs[scene];
  if (!config) {
    return [];
  }
  const { width, depth } = config;
  const wallThickness = 0.4;
  const halfW = width / 2;
  const halfD = depth / 2;
  const doorWidth = 2.4;
  const doorGap = (width - doorWidth) / 2;

  const baseColliders: ColliderRect[] = [
    {
      minX: -halfW,
      maxX: halfW,
      minZ: halfD - wallThickness,
      maxZ: halfD,
      label: "interior_back_wall",
    },
    {
      minX: -halfW,
      maxX: -halfW + wallThickness,
      minZ: -halfD,
      maxZ: halfD,
      label: "interior_left_wall",
    },
    {
      minX: halfW - wallThickness,
      maxX: halfW,
      minZ: -halfD,
      maxZ: halfD,
      label: "interior_right_wall",
    },
    {
      minX: -halfW,
      maxX: -halfW + doorGap,
      minZ: -halfD,
      maxZ: -halfD + wallThickness,
      label: "interior_front_left",
    },
    {
      minX: halfW - doorGap,
      maxX: halfW,
      minZ: -halfD,
      maxZ: -halfD + wallThickness,
      label: "interior_front_right",
    },
  ];

  const propCollidersByScene: Record<SceneId, { centerX: number; centerZ: number; width: number; depth: number; label: string }[]> = {
    hub: [],
    clinic_interior: [
      { centerX: 0, centerZ: 5.0, width: 3.2, depth: 0.8, label: "clinic_counter" },
    ],
    vendor_interior: [
      { centerX: 0, centerZ: 1.0, width: 3.0, depth: 0.8, label: "vendor_counter" },
    ],
    ops_interior: [
      { centerX: 0, centerZ: 2.0, width: 3.6, depth: 1.2, label: "ops_table" },
    ],
    district_exterior: [],
    district_gate: [],
    yard_outskirts: [],
    relay_spire: [],
    relay_site: [],
    shard_caches: [],
    courier_cache: [],
    safehouse_interior: [],
    corridor: [],
    ether_seam: [],
    ether_vault: [],
    ether_icewall: [],
    ether_backdoor: [],
    corp_telemetry: [],
    exfil_zone: [],
  };

  const propColliders = (propCollidersByScene[scene] ?? []).map((prop) => ({
    minX: prop.centerX - prop.width / 2,
    maxX: prop.centerX + prop.width / 2,
    minZ: prop.centerZ - prop.depth / 2,
    maxZ: prop.centerZ + prop.depth / 2,
    label: prop.label,
  }));

  return [...baseColliders, ...propColliders];
};

type InteriorConfig = {
  label: string;
  width: number;
  depth: number;
  height: number;
  floor: string;
  wall: string;
  accent: string;
  light: string;
};

const interiorConfigs: Record<SceneId, InteriorConfig | null> = {
  hub: null,
  clinic_interior: {
    label: "Clinic",
    width: 20,
    depth: 15.6,
    height: 6.0,
    floor: "#142028",
    wall: "#1e2b33",
    accent: "#3bb6c1",
    light: "#9be6ff",
  },
  vendor_interior: {
    label: "Vendor",
    width: 20,
    depth: 15.6,
    height: 5.6,
    floor: "#191f26",
    wall: "#242b33",
    accent: "#d9a25f",
    light: "#f0d6a5",
  },
  ops_interior: {
    label: "Ops",
    width: 24,
    depth: 19.6,
    height: 6.0,
    floor: "#161c22",
    wall: "#1e262f",
    accent: "#f26c6c",
    light: "#ffb0b0",
  },
  district_exterior: {
    label: "District",
    width: 30,
    depth: 30,
    height: 6.0,
    floor: "#0f141a",
    wall: "#1c232a",
    accent: "#3bb6c1",
    light: "#9be6ff",
  },
  district_gate: {
    label: "District Gate",
    width: 12,
    depth: 10,
    height: 4.0,
    floor: "#12181f",
    wall: "#2a333c",
    accent: "#f2b665",
    light: "#ffd9a3",
  },
  yard_outskirts: {
    label: "Yard Outskirts",
    width: 24,
    depth: 18,
    height: 5.0,
    floor: "#0f1318",
    wall: "#1a2026",
    accent: "#4aa0a8",
    light: "#9be6ff",
  },
  relay_spire: {
    label: "Relay Spire",
    width: 20,
    depth: 20,
    height: 6.0,
    floor: "#0e141c",
    wall: "#1a2430",
    accent: "#46d0ff",
    light: "#b2f2ff",
  },
  relay_site: {
    label: "Relay Site",
    width: 10,
    depth: 8,
    height: 3.0,
    floor: "#131a22",
    wall: "#222c35",
    accent: "#41c9ff",
    light: "#b5f4ff",
  },
  shard_caches: {
    label: "Shard Caches",
    width: 18,
    depth: 14,
    height: 5.0,
    floor: "#11151c",
    wall: "#1c2330",
    accent: "#7e6cff",
    light: "#c3b6ff",
  },
  courier_cache: {
    label: "Courier Cache",
    width: 14,
    depth: 10,
    height: 4.0,
    floor: "#151a1f",
    wall: "#262d35",
    accent: "#d9a25f",
    light: "#f0d6a5",
  },
  safehouse_interior: {
    label: "Safehouse",
    width: 10,
    depth: 8,
    height: 3.0,
    floor: "#141820",
    wall: "#232a33",
    accent: "#7a9aa0",
    light: "#e6c59a",
  },
  corridor: {
    label: "Corridor",
    width: 8,
    depth: 12,
    height: 3.0,
    floor: "#11161c",
    wall: "#242b33",
    accent: "#f26c6c",
    light: "#ffb0b0",
  },
  ether_seam: {
    label: "Ether Seam",
    width: 14,
    depth: 14,
    height: 6.0,
    floor: "#05070c",
    wall: "#0b1118",
    accent: "#46f0ff",
    light: "#ff62d0",
  },
  ether_vault: {
    label: "Ether Vault",
    width: 12,
    depth: 12,
    height: 6.0,
    floor: "#05070c",
    wall: "#10151c",
    accent: "#ffd27c",
    light: "#4ad7ff",
  },
  ether_icewall: {
    label: "Ether Icewall",
    width: 16,
    depth: 10,
    height: 6.0,
    floor: "#05070c",
    wall: "#0a111a",
    accent: "#9bd8ff",
    light: "#c7f0ff",
  },
  ether_backdoor: {
    label: "Ether Backdoor",
    width: 10,
    depth: 10,
    height: 6.0,
    floor: "#05060b",
    wall: "#0c1118",
    accent: "#8b5cff",
    light: "#4cff9b",
  },
  corp_telemetry: {
    label: "Corp Telemetry",
    width: 12,
    depth: 10,
    height: 5.0,
    floor: "#081019",
    wall: "#13202a",
    accent: "#4fa3ff",
    light: "#ff6a6a",
  },
  exfil_zone: {
    label: "Exfil Zone",
    width: 16,
    depth: 12,
    height: 5.0,
    floor: "#0f141a",
    wall: "#1b222a",
    accent: "#3bb6c1",
    light: "#9be6ff",
  },
};

const InteriorShell = ({
  scene,
  onGroundClick,
}: {
  scene: SceneId;
  onGroundClick?: (event: unknown) => void;
}) => {
  const config = interiorConfigs[scene];
  if (!config) {
    return null;
  }
  const { width, depth, height, floor, wall, accent } = config;
  const wallThickness = 0.4;
  const halfW = width / 2;
  const halfD = depth / 2;
  const doorWidth = 2.4;
  const doorGap = (width - doorWidth) / 2;
  const doorHeight = 2.4;

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} onPointerUp={onGroundClick}>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial color={floor} />
      </mesh>
      <mesh position={[0, height, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial color="#0b0f14" />
      </mesh>
      <mesh position={[0, height / 2, halfD - wallThickness / 2]}>
        <boxGeometry args={[width, height, wallThickness]} />
        <meshStandardMaterial color={wall} />
      </mesh>
      <mesh position={[halfW - wallThickness / 2, height / 2, 0]}>
        <boxGeometry args={[wallThickness, height, depth]} />
        <meshStandardMaterial color={wall} />
      </mesh>
      <mesh position={[-halfW + wallThickness / 2, height / 2, 0]}>
        <boxGeometry args={[wallThickness, height, depth]} />
        <meshStandardMaterial color={wall} />
      </mesh>
      <mesh
        position={[-doorWidth / 2 - doorGap / 2, height / 2, -halfD + wallThickness / 2]}
      >
        <boxGeometry args={[doorGap, height, wallThickness]} />
        <meshStandardMaterial color={wall} />
      </mesh>
      <mesh
        position={[doorWidth / 2 + doorGap / 2, height / 2, -halfD + wallThickness / 2]}
      >
        <boxGeometry args={[doorGap, height, wallThickness]} />
        <meshStandardMaterial color={wall} />
      </mesh>
      <mesh position={[0, doorHeight / 2, -halfD + wallThickness / 2]}>
        <boxGeometry args={[doorWidth, doorHeight, wallThickness * 0.6]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0, 0.9, 2.4]}>
        <boxGeometry args={[3.2, 0.9, 0.7]} />
        <meshStandardMaterial color={wall} />
      </mesh>
    </group>
  );
};

const InteriorMesh = ({ scene }: { scene: SceneId }) => {
  const path = INTERIOR_GLBS[scene];
  if (!path) {
    return null;
  }
  const normalizedPath = normalizeAssetPath(path);
  const gltf = useGLTF(normalizedPath);
  if (!gltf?.scene) {
    return null;
  }
  return <Clone object={gltf.scene} />;
};

const InteriorGround = ({
  scene,
  onGroundClick,
}: {
  scene: SceneId;
  onGroundClick?: (event: unknown) => void;
}) => {
  const config = interiorConfigs[scene];
  if (!config) {
    return null;
  }
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} onPointerUp={onGroundClick}>
      <planeGeometry args={[config.width, config.depth]} />
      <meshStandardMaterial color="#0a0e12" transparent opacity={0} />
    </mesh>
  );
};

const HubFacades = () => {
  return (
    <group>
      {HUB_PORTALS.map((portal) => (
        <group key={`${portal.id}-facade`} position={[portal.position[0], 0, portal.position[2] + 2.6]}>
          <mesh position={[0, 1.6, 0]}>
            <boxGeometry args={[4.8, 3.2, 3.4]} />
            <meshStandardMaterial color="#1c232a" />
          </mesh>
          <mesh position={[0, 1.4, -1.6]}>
            <boxGeometry args={[2.4, 2.6, 0.25]} />
            <meshStandardMaterial color="#2f3b44" emissive="#0c141b" emissiveIntensity={0.25} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// Neon grid floor for hub
const HubGridFloor = () => {
  return (
    <group position={[0, -1, 0]}>
      {/* Solid dark slate base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color="#0a0e12" />
      </mesh>
      {/* Neon grid lines */}
      <Grid
        position={[0, 0.01, 0]}
        args={[80, 80]}
        cellSize={2}
        cellThickness={0.6}
        cellColor="#00ccff"
        sectionSize={10}
        sectionThickness={1.2}
        sectionColor="#00ffcc"
        fadeDistance={60}
        fadeStrength={1}
        infiniteGrid={false}
      />
    </group>
  );
};

const HubProps = () => {
  const gltf = useGLTF(normalizeAssetPath(HUB_PROPS_GLB));
  if (!gltf?.scene) {
    return null;
  }
  return <Clone object={gltf.scene} />;
};

// Hub city building positions - matching Blender layout
// Blender (X, Y, Z) -> Three.js (X, Z, Y) where Y is up in Three.js
// Buildings have centered origins, so Y = scale/2 to sit on floor
const HUB_BUILDINGS = [
  {
    id: "bld_hub_spire_a",
    path: "generated/meshes/img-1768357714202-bld_hub_spire_a/tripo/model.glb",
    position: [0, 17.5 / 2, 0] as [number, number, number],  // Center
    rotation: 0,
    scale: 17.5,
  },
  {
    id: "bld_hub_clinic_a",
    path: "generated/meshes/img-1768357755086-bld_hub_clinic_a/tripo/model.glb",
    position: [-13.0, 10 / 2, 0] as [number, number, number],  // West
    rotation: Math.PI / 2,
    scale: 10,
  },
  {
    id: "bld_hub_vendor_a",
    path: "generated/meshes/img-1768357796365-bld_hub_vendor_a/tripo/model.glb",
    position: [13.0, 8.8 / 2, 0] as [number, number, number],  // East
    rotation: -Math.PI / 2,
    scale: 8.8,
  },
  {
    id: "bld_hub_ops_a",
    path: "generated/meshes/img-1768357841155-bld_hub_ops_a/tripo/model.glb",
    position: [0, 13.7 / 2, 13.0] as [number, number, number],  // North
    rotation: Math.PI,
    scale: 13.7,
  },
];

// HUB_FLOOR_GLB removed - using neon grid floor instead
const HUB_PROPS_GLB = "assets/exported/glb/hub_props_temp.glb";

const HUB_BUILDING_LABELS: Record<string, string> = {
  bld_hub_spire_a: "The Spire",
  bld_hub_clinic_a: "Streetdeck Clinic",
  bld_hub_vendor_a: "Vendor Stall",
  bld_hub_ops_a: "Agent Ops",
};

const BUILDING_PORTALS: Record<string, { target: SceneId; spawn?: [number, number, number] } | null> = {
  bld_hub_clinic_a: { target: "clinic_interior", spawn: [0, 0.6, -3.0] },
  bld_hub_vendor_a: { target: "vendor_interior", spawn: [0, 0.6, -3.0] },
  bld_hub_ops_a: { target: "ops_interior", spawn: [0, 0.6, -4.0] },
  bld_hub_spire_a: null,
};

const INTERIOR_GLBS: Record<SceneId, string | null> = {
  hub: null,
  clinic_interior: "assets/exported/glb/interiors/clinic_interior.glb",
  vendor_interior: "assets/exported/glb/interiors/vendor_interior.glb",
  ops_interior: "assets/exported/glb/interiors/ops_interior.glb",
  district_exterior: "assets/exported/glb/scenes/district_exterior.glb",
  district_gate: "assets/exported/glb/scenes/district_gate.glb",
  yard_outskirts: "assets/exported/glb/scenes/yard_outskirts.glb",
  relay_spire: "assets/exported/glb/scenes/relay_spire.glb",
  relay_site: "assets/exported/glb/scenes/relay_site.glb",
  shard_caches: "assets/exported/glb/scenes/shard_caches.glb",
  courier_cache: "assets/exported/glb/scenes/courier_cache.glb",
  safehouse_interior: "assets/exported/glb/scenes/safehouse_interior.glb",
  corridor: "assets/exported/glb/scenes/corridor.glb",
  ether_seam: "assets/exported/glb/scenes/ether_seam.glb",
  ether_vault: "assets/exported/glb/scenes/ether_vault.glb",
  ether_icewall: "assets/exported/glb/scenes/ether_icewall.glb",
  ether_backdoor: "assets/exported/glb/scenes/ether_backdoor.glb",
  corp_telemetry: "assets/exported/glb/scenes/corp_telemetry.glb",
  exfil_zone: "assets/exported/glb/scenes/exfil_zone.glb",
};


type SavedOverride = {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number | [number, number, number];
};

type HubCityGeometryProps = {
  editMode?: EditModeState;
  editableRefs?: MutableRefObject<Map<string, Group>>;
  onEditSelect?: (id: string) => void;
  savedOverrides?: Map<string, SavedOverride>;
  onBuildingActivate?: (id: string) => void;
  interactionEnabled?: boolean;
};

const HubCityGeometry = ({
  editMode,
  editableRefs,
  onEditSelect,
  savedOverrides,
  onBuildingActivate,
  interactionEnabled = true,
}: HubCityGeometryProps) => {
  const [hoveredBuildingId, setHoveredBuildingId] = useState<string | null>(null);

  return (
    <group>
      {/* Load Tripo buildings */}
      {HUB_BUILDINGS.map((building) => {
        const isEditSelected = editMode?.enabled && editMode.selectedId === building.id;
        const override = savedOverrides?.get(building.id);
        const position = override?.position ?? building.position;
        const rotation = override?.rotation ?? [0, building.rotation, 0];
        const scale = override?.scale ?? building.scale;
        const scaleValue = typeof scale === "number" ? scale : Array.isArray(scale) ? scale[1] : 6;
        const labelHeight = Math.max(2.6, scaleValue * 0.55);
        const label = HUB_BUILDING_LABELS[building.id] ?? building.id;
        const showHover = hoveredBuildingId === building.id && !editMode?.enabled && interactionEnabled;
        return (
          <group
            key={building.id}
            ref={(ref) => {
              if (ref && editableRefs) editableRefs.current.set(building.id, ref);
            }}
            position={position}
            rotation={rotation as [number, number, number]}
            scale={typeof scale === "number" ? scale : scale}
            onPointerOver={(event) => {
              if (!interactionEnabled || editMode?.enabled) {
                return;
              }
              event.stopPropagation();
              setHoveredBuildingId(building.id);
            }}
            onPointerOut={(event) => {
              if (!interactionEnabled || editMode?.enabled) {
                return;
              }
              event.stopPropagation();
              setHoveredBuildingId((current) => (current === building.id ? null : current));
            }}
            onPointerUp={(event) => {
              if (typeof event.button === "number" && event.button !== 0) {
                return;
              }
              if (!interactionEnabled) {
                return;
              }
              if (editMode?.enabled && onEditSelect) {
                event.stopPropagation();
                onEditSelect(building.id);
                return;
              }
              if (onBuildingActivate) {
                event.stopPropagation();
                onBuildingActivate(building.id);
              }
            }}
          >
            <Suspense fallback={null}>
              <HubBuildingMesh path={building.path} />
            </Suspense>
            {/* Edit selection ring for buildings */}
            {isEditSelected && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
                <ringGeometry args={[0.4, 0.6, 32]} />
                <meshBasicMaterial color="#ffff00" transparent opacity={0.6} />
              </mesh>
            )}
            {showHover && (
              <Html position={[0, labelHeight, 0]} center>
                <div className="world-tooltip">{label}</div>
              </Html>
            )}
          </group>
        );
      })}
      {/* Street lights with neon glow - matching Blender positions */}
      {[
        [-8, 0, -8], [8, 0, -8], [-8, 0, 8], [8, 0, 8],
        [-12, 0, 0], [12, 0, 0], [0, 0, -12], [0, 0, 12],
      ].map((pos, i) => {
        const lightId = `streetlight_${i}`;
        const override = savedOverrides?.get(lightId);
        const lightPos = override?.position ?? pos as [number, number, number];
        const lightScale = override?.scale ?? 1.5;
        return (
        <group key={`streetlight-${i}`} position={lightPos}>
          <pointLight
            color={i % 2 === 0 ? "#00ffff" : "#ff00ff"}
            intensity={0.8}
            distance={12}
            position={[0, 3, 0]}
          />
          <Suspense fallback={null}>
            <group scale={lightScale}>
              <StreetlightMesh />
            </group>
          </Suspense>
        </group>
        );
      })}
    </group>
  );
};

// Separate mesh component for building (no transform props)
const HubBuildingMesh = ({ path }: { path: string }) => {
  const normalizedPath = normalizeAssetPath(path);
  const gltf = useGLTF(normalizedPath);
  if (!gltf?.scene) {
    return (
      <mesh>
        <boxGeometry args={[1, 2, 1]} />
        <meshStandardMaterial color="#ff00ff" wireframe />
      </mesh>
    );
  }
  return <Clone object={gltf.scene} />;
};

// Sci-fi streetlight mesh component
const STREETLIGHT_PATH = "assets/exported/glb/props/prop_streetlight_scifi_a.glb";
const StreetlightMesh = () => {
  const normalizedPath = normalizeAssetPath(STREETLIGHT_PATH);
  const gltf = useGLTF(normalizedPath);
  if (!gltf?.scene) {
    // Fallback primitive if mesh fails to load
    return (
      <group>
        <mesh position={[0, 2, 0]}>
          <cylinderGeometry args={[0.08, 0.12, 4, 6]} />
          <meshStandardMaterial color="#1a1a1a" />
        </mesh>
        <mesh position={[0, 4.2, 0]}>
          <sphereGeometry args={[0.25, 8, 8]} />
          <meshStandardMaterial color="#00ffff" emissive="#00ffff" emissiveIntensity={2} />
        </mesh>
      </group>
    );
  }
  return <Clone object={gltf.scene} />;
};

const hubSignage: {
  id: string;
  label: string;
  position: [number, number, number];
  color: string;
}[] = [
  // Signs above building entrances on the new city grid
  { id: "hub_sign_clinic", label: "Clinic", position: [-22, 4.5, 0], color: "#3bb6c1" },
  { id: "hub_sign_vendor", label: "Vendor", position: [22, 4.5, 0], color: "#d9a25f" },
  { id: "hub_sign_ops", label: "Ops", position: [0, 4.5, 22], color: "#f26c6c" },
  { id: "hub_sign_spire", label: "The Spire", position: [0, 8, 0], color: "#9be6ff" },
];

const hubWayfinding: {
  id: string;
  label: string;
  position: [number, number, number];
  color: string;
}[] = [
  // Wayfinding signs along streets
  { id: "hub_wayfinding_south", label: "South Plaza", position: [0, 1.6, -28], color: "#6fb9d0" },
  { id: "hub_wayfinding_north", label: "Ops District", position: [0, 1.6, 28], color: "#6fb9d0" },
];

const hubProps: {
  id: string;
  position: [number, number, number];
  scale: number;
  color: string;
}[] = [
  // Scattered props around the city streets and plaza
  { id: "hub_prop_crate_1", position: [-5, 0.3, -18], scale: 0.5, color: "#35414b" },
  { id: "hub_prop_crate_2", position: [12, 0.3, 15], scale: 0.5, color: "#35414b" },
  { id: "hub_prop_terminal_1", position: [6, 0.3, -20], scale: 0.55, color: "#2c3842" },
  { id: "hub_prop_pipe_1", position: [-15, 0.25, -10], scale: 0.5, color: "#2b333b" },
  { id: "hub_prop_pipe_2", position: [18, 0.25, 8], scale: 0.5, color: "#2b333b" },
];

const interiorProps: Record<SceneId, { id: string; position: [number, number, number]; color: string }[]> = {
  hub: [],
  clinic_interior: [
    { id: "clinic_prop_case", position: [-2.2, 0.3, -0.4], color: "#2c3d46" },
    { id: "clinic_prop_cart", position: [2.1, 0.3, 0.6], color: "#2f424d" },
  ],
  vendor_interior: [
    { id: "vendor_prop_crate", position: [-2.1, 0.3, -0.2], color: "#2f2f2f" },
    { id: "vendor_prop_counter", position: [2.2, 0.3, 0.4], color: "#3a2e24" },
  ],
  ops_interior: [
    { id: "ops_prop_case", position: [-2.0, 0.3, -0.4], color: "#2b323a" },
    { id: "ops_prop_console", position: [2.2, 0.3, 0.6], color: "#2f3942" },
  ],
  district_exterior: [],
  district_gate: [],
  yard_outskirts: [],
  relay_spire: [],
  relay_site: [],
  shard_caches: [],
  courier_cache: [],
  safehouse_interior: [],
  corridor: [],
  ether_seam: [],
  ether_vault: [],
  ether_icewall: [],
  ether_backdoor: [],
  corp_telemetry: [],
  exfil_zone: [],
};

const AmbientAudio = ({ enabled, scene }: { enabled: boolean; scene: SceneId }) => {
  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      return;
    }
    const AudioContextClass =
      window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) {
      return;
    }
    const context = new AudioContextClass();
    const gain = context.createGain();
    gain.gain.value = 0.015;
    const osc = context.createOscillator();
    osc.type = "sine";
    osc.frequency.value = scene === "hub" ? 55 : scene === "ops_interior" ? 72 : 64;
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start();

    const resume = () => {
      if (context.state === "suspended") {
        context.resume().catch(() => undefined);
      }
    };
    window.addEventListener("pointerdown", resume, { once: true });
    return () => {
      window.removeEventListener("pointerdown", resume);
      osc.stop();
      context.close().catch(() => undefined);
    };
  }, [enabled, scene]);

  return null;
};

// ============================================================================
// Edit Mode Components
// ============================================================================

type EditableWrapperProps = {
  id: string;
  children: React.ReactNode;
  editMode: EditModeState;
  onSelect: (id: string) => void;
  onTransformChange: (id: string, position: [number, number, number], rotation: [number, number, number], scale: [number, number, number]) => void;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
};

const EditableWrapper = ({
  id,
  children,
  editMode,
  onSelect,
  onTransformChange,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}: EditableWrapperProps) => {
  const groupRef = useRef<Group>(null);
  const isSelected = editMode.enabled && editMode.selectedId === id;
  const scaleArray: [number, number, number] = typeof scale === "number"
    ? [scale, scale, scale]
    : scale;

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!editMode.enabled) return;
    e.stopPropagation();
    onSelect(id);
  };

  const handleTransformEnd = () => {
    if (!groupRef.current) return;
    const pos = groupRef.current.position;
    const rot = groupRef.current.rotation;
    const scl = groupRef.current.scale;
    onTransformChange(
      id,
      [pos.x, pos.y, pos.z],
      [rot.x, rot.y, rot.z],
      [scl.x, scl.y, scl.z]
    );
  };

  return (
    <>
      <group
        ref={groupRef}
        position={position}
        rotation={rotation}
        scale={scaleArray}
        onClick={handleClick}
      >
        {children}
        {/* Selection highlight */}
        {isSelected && (
          <mesh position={[0, 0.1, 0]}>
            <ringGeometry args={[0.8, 1.0, 32]} />
            <meshBasicMaterial color="#ffff00" transparent opacity={0.5} />
          </mesh>
        )}
      </group>
      {isSelected && groupRef.current && (
        <TransformControls
          object={groupRef.current}
          mode={editMode.transformMode}
          onMouseUp={handleTransformEnd}
          size={0.8}
        />
      )}
    </>
  );
};

// Edit mode UI overlay
const EditModeUI = ({
  editMode,
  onToggleEdit,
  onSetMode,
  onExport,
  onReset,
}: {
  editMode: EditModeState;
  onToggleEdit: () => void;
  onSetMode: (mode: TransformMode) => void;
  onExport: () => void;
  onReset: () => void;
}) => {
  if (!editMode.enabled) {
    return (
      <div className="edit-mode-toggle">
        <button onClick={onToggleEdit} title="Enter Edit Mode (Y)">
          🔧 Edit Mode
        </button>
      </div>
    );
  }

  return (
    <div className="edit-mode-panel">
      <div className="edit-mode-header">
        <span>✏️ Edit Mode</span>
        <button onClick={onToggleEdit} className="edit-mode-close">✕</button>
      </div>
      <div className="edit-mode-tools">
        <button
          className={editMode.transformMode === "translate" ? "active" : ""}
          onClick={() => onSetMode("translate")}
          title="Move (G)"
        >
          ↔️ Move
        </button>
        <button
          className={editMode.transformMode === "rotate" ? "active" : ""}
          onClick={() => onSetMode("rotate")}
          title="Rotate (R)"
        >
          🔄 Rotate
        </button>
        <button
          className={editMode.transformMode === "scale" ? "active" : ""}
          onClick={() => onSetMode("scale")}
          title="Scale (T)"
        >
          📐 Scale
        </button>
      </div>
      {editMode.selectedId && (
        <div className="edit-mode-selected">
          Selected: {editMode.selectedId}
        </div>
      )}
      <div className="edit-mode-actions">
        <button onClick={onExport} title="Export positions to console">
          📋 Export
        </button>
        <button onClick={onReset} title="Reset all transforms">
          ↩️ Reset
        </button>
      </div>
    </div>
  );
};

const CharacterAnimator = ({
  meshRef,
  stateRef,
  anchorPosition,
}: {
  meshRef: MutableRefObject<Object3D | null>;
  stateRef: MutableRefObject<CharacterAnimState>;
  anchorPosition?: MutableRefObject<Vector3>;
}) => {
  const baseY = useRef<number | null>(null);
  const baseRot = useRef<number | null>(null);
  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) {
      return;
    }
    if (baseY.current === null) {
      baseY.current = mesh.position.y;
    }
    if (baseRot.current === null) {
      baseRot.current = mesh.rotation.y;
    }
    const t = clock.getElapsedTime();
    const state = stateRef.current;
    let bob = 0;
    let sway = 0;
    // Only animate when moving - NPCs stand firmly on ground
    if (state === "walk") {
      bob = Math.abs(Math.sin(t * 6)) * 0.05;
      sway = Math.sin(t * 3.2) * 0.04;
    } else if (state === "run") {
      bob = Math.abs(Math.sin(t * 9)) * 0.08;
      sway = Math.sin(t * 4.5) * 0.06;
    } else if (state === "interact") {
      bob = Math.sin(t * 10) * 0.03;
      sway = Math.sin(t * 6) * 0.06;
    }
    // idle state: no bob or sway - characters stand still
    const anchorY = anchorPosition?.current?.y ?? baseY.current ?? mesh.position.y;
    mesh.position.y = anchorY + bob;
    mesh.rotation.y = (baseRot.current ?? 0) + sway;
  });
  return null;
};

type AnimatedFallbackProps = ComponentProps<typeof FallbackMesh> & {
  animationState?: CharacterAnimState;
};

const AnimatedFallbackMesh = ({
  kind,
  animationState,
  ...props
}: AnimatedFallbackProps) => {
  const meshRef = useRef<Object3D | null>(null);
  const stateRef = useRef<CharacterAnimState>(animationState ?? "idle");
  stateRef.current = animationState ?? stateRef.current;
  return (
    <>
      <FallbackMesh ref={meshRef} kind={kind} {...props} />
      <CharacterAnimator meshRef={meshRef} stateRef={stateRef} />
    </>
  );
};

type PointerHandler = (event: ThreeEvent<PointerEvent>) => void;

type AssetMeshProps = {
  asset: AssetEntry | null;
  fallbackKind: FallbackKind;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number] | Vector3;
  color?: string;
  visible?: boolean;
  onPointerOver?: PointerHandler;
  onPointerOut?: PointerHandler;
  onPointerUp?: PointerHandler;
};

type LoadedAssetMeshProps = Omit<AssetMeshProps, "asset"> & {
  asset: AssetEntry;
};

const LoadedAssetMesh = forwardRef<Object3D, LoadedAssetMeshProps>(
  (
    { asset, fallbackKind, color, position, rotation, scale, visible = true, onPointerOver, onPointerOut, onPointerUp },
    ref
  ) => {
    const gltf = useGLTF(normalizeAssetPath(asset.path));
    const finalScale = applyAssetScale(scale, asset.scale);
    if (!gltf?.scene) {
      return (
        <FallbackMesh
          ref={ref}
          kind={fallbackKind}
          color={color}
          position={position}
          rotation={rotation}
          scale={toScalarScale(scale)}
          visible={visible}
          onPointerOver={onPointerOver}
          onPointerOut={onPointerOut}
          onPointerUp={onPointerUp}
        />
      );
    }
    return (
      <group
        ref={ref as Ref<Group>}
        position={position}
        rotation={rotation}
        scale={finalScale}
        visible={visible}
        onPointerOver={onPointerOver}
        onPointerOut={onPointerOut}
        onPointerUp={onPointerUp}
      >
        <Clone object={gltf.scene} />
      </group>
    );
  }
);

LoadedAssetMesh.displayName = "LoadedAssetMesh";

const AssetMesh = forwardRef<Object3D, AssetMeshProps>(
  ({ asset, fallbackKind, color, ...props }, ref) => {
    if (!asset) {
      return (
        <FallbackMesh
          ref={ref}
          kind={fallbackKind}
          color={color}
          position={props.position}
          rotation={props.rotation}
          scale={toScalarScale(props.scale)}
          visible={props.visible}
          onPointerOver={props.onPointerOver}
          onPointerOut={props.onPointerOut}
          onPointerUp={props.onPointerUp}
        />
      );
    }
    return (
      <Suspense
        fallback={
          <FallbackMesh
            ref={ref}
            kind={fallbackKind}
            color={color}
            position={props.position}
            rotation={props.rotation}
            scale={toScalarScale(props.scale)}
            visible={props.visible}
            onPointerOver={props.onPointerOver}
            onPointerOut={props.onPointerOut}
            onPointerUp={props.onPointerUp}
          />
        }
      >
        <LoadedAssetMesh ref={ref} asset={asset} fallbackKind={fallbackKind} color={color} {...props} />
      </Suspense>
    );
  }
);

AssetMesh.displayName = "AssetMesh";

type AnimatedAssetProps = AssetMeshProps & {
  animationState?: CharacterAnimState;
};

const AnimatedAssetMesh = ({ animationState, ...props }: AnimatedAssetProps) => {
  const meshRef = useRef<Object3D | null>(null);
  const stateRef = useRef<CharacterAnimState>(animationState ?? "idle");
  stateRef.current = animationState ?? stateRef.current;
  return (
    <>
      <AssetMesh ref={meshRef} {...props} />
      <CharacterAnimator meshRef={meshRef} stateRef={stateRef} />
    </>
  );
};

const SceneDressing = ({ scene }: { scene: SceneId }) => {
  const config = interiorConfigs[scene];
  const props = interiorProps[scene] ?? [];
  const signageColor = config?.accent ?? "#2a7b7c";
  const hasInteriorGlb = scene !== "hub" && Boolean(INTERIOR_GLBS[scene]);
  const exitSignZ = config ? -config.depth / 2 + 0.5 : -3.4;
  return (
    <group>
      {scene === "hub" ? (
        <>
          {hubProps.map((prop) => (
            <FallbackMesh
              key={prop.id}
              kind="prop"
              position={prop.position}
              scale={prop.scale}
              color={prop.color}
            />
          ))}
          {hubSignage.map((sign) => (
            <group key={sign.id} position={sign.position}>
              <mesh position={[0, -0.2, 0]}>
                <planeGeometry args={[2.6, 0.6]} />
                <meshStandardMaterial color="#111820" emissive={sign.color} emissiveIntensity={0.6} />
              </mesh>
              <Text
                fontSize={0.4}
                color={sign.color}
                anchorX="center"
                anchorY="middle"
                position={[0, 0, 0.1]}
              >
                {sign.label}
              </Text>
            </group>
          ))}
          {hubWayfinding.map((sign) => (
            <group key={sign.id} position={sign.position}>
              <mesh position={[0, -0.2, 0]}>
                <planeGeometry args={[2.2, 0.5]} />
                <meshStandardMaterial color="#0e141a" emissive={sign.color} emissiveIntensity={0.5} />
              </mesh>
              <Text
                fontSize={0.32}
                color={sign.color}
                anchorX="center"
                anchorY="middle"
                position={[0, 0, 0.1]}
              >
                {sign.label}
              </Text>
            </group>
          ))}
          {/* Central area ambient light */}
          <pointLight position={[0, 10, 0]} color="#9be6ff" intensity={1.5} distance={40} />
        </>
      ) : (
        <>
          {!hasInteriorGlb &&
            props.map((prop) => (
              <FallbackMesh
                key={prop.id}
                kind="prop"
                position={prop.position}
                scale={0.6}
                color={prop.color}
              />
            ))}
          <mesh position={[0, 1.8, exitSignZ]}>
            <planeGeometry args={[3, 0.6]} />
            <meshStandardMaterial
              color="#121a22"
              emissive={signageColor}
              emissiveIntensity={0.7}
            />
          </mesh>
          {config ? (
            <Text
              fontSize={0.38}
              color={config.light}
              anchorX="center"
              anchorY="middle"
              position={[0, 1.8, -3.3]}
            >
              {config.label}
            </Text>
          ) : null}
        </>
      )}
    </group>
  );
};

const WorldScene = ({
  layout,
  progression,
  mode,
  lootCrates,
  onOpenTerminal,
  onPickupLoot,
  activeTerminalApp = null,
  onCloseTerminal,
  initialPlayerPosition,
  onPlayerPositionChange,
  restrictToMissionBoard = false,
}: WorldSceneProps) => {
  const [assets, setAssets] = useState<AssetEntry[]>([]);
  const [poiToAssetMap, setPoiToAssetMap] = useState<Map<string, string>>(new Map());
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const pendingActivation = useRef<string | null>(null);

  // Edit mode state
  const [editMode, setEditMode] = useState<EditModeState>({
    enabled: false,
    selectedId: null,
    transformMode: "translate",
    objects: new Map(),
    isDragging: false,
  });

  // Store original transforms for reset
  const originalTransforms = useRef<Map<string, EditableObjectData>>(new Map());

  // Persisted edit overrides (saved to localStorage)
  const EDIT_OVERRIDES_KEY = "cipherphall_edit_overrides";
  const [savedOverrides, setSavedOverrides] = useState<Map<string, {
    position: [number, number, number];
    rotation: [number, number, number];
    scale: number | [number, number, number];
  }>>(new Map());

  // Load saved overrides from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(EDIT_OVERRIDES_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        const map = new Map(Object.entries(parsed));
        setSavedOverrides(map as typeof savedOverrides);
        console.log("[EditMode] Loaded saved overrides:", map.size, "objects");
      }
    } catch (err) {
      console.warn("[EditMode] Failed to load saved overrides:", err);
    }
  }, []);

  // Store refs to editable objects for TransformControls
  const editableRefs = useRef<Map<string, Group>>(new Map());
  const playerRef = useRef<Object3D | null>(null);
  const playerPosition = useRef(new Vector3(0, 0.6, 0));
  const playerTarget = useRef<Vector3 | null>(null);
  const lastMoveDir = useRef(new Vector3(0, 0, 1));
  const positionDirty = useRef(false);
  const [activeScene, setActiveScene] = useState<SceneId>("hub");
  const [cameraMode, setCameraMode] = useState<CameraMode>("follow");
  // Camera-relative movement: arrow keys move relative to camera view (default: on)
  const [cameraRelativeMovement, setCameraRelativeMovement] = useState(true);
  // Force isometric for diorama board hub view
  const effectiveCameraMode: CameraMode =
    mode === "terminal" ? "firstperson"
    : (USE_DIORAMA_BOARD && activeScene === "hub") ? "isometric"
    : cameraMode;
  const returnPositionRef = useRef<Vector3 | null>(null);
  const playerAnimState = useRef<CharacterAnimState>("idle");
  const playerInteractPulse = useRef(0);
  const baseHeight = 0;
  const inputState = useRef<InputState>({
    forward: false,
    back: false,
    left: false,
    right: false,
    sprint: false,
    rotateLeft: false,
    rotateRight: false,
  });
  const cameraYaw = useRef(ISO_FOLLOW_CONFIG.initialYaw);
  const jumpQueued = useRef(false);
  const verticalVelocity = useRef(0);

  // Hex movement system refs (Card Hunter style)
  const hexMovementRef = useRef<HexMovementControllerRef>(null);
  const playerHex = useRef<HexCoord>({ q: 0, r: 0 });
  const hexFacing = useRef<number>(0);

  // Hub bounds for hex movement (size 25 = 51x51 hex grid)
  const hubBounds = useMemo<HubGridBounds>(() => createHubBounds(25), []);

  // Whether to use hex-based movement
  const useHexMovement = USE_STANDEE_RENDERING && USE_HEX_MOVEMENT;

  useEffect(() => {
    let mounted = true;
    loadAssetsWithPoiMapping()
      .then(({ manifest, poiToAsset }) => {
        if (mounted) {
          setAssets(manifest.assets ?? []);
          setPoiToAssetMap(poiToAsset);
          if (poiToAsset.size > 0) {
            console.log("[WorldScene] POI-to-asset mappings loaded:", Object.fromEntries(poiToAsset));
          }
        }
      })
      .catch((err) => {
        console.error("[WorldScene] Failed to load assets:", err);
        if (mounted) {
          setAssets([]);
          setPoiToAssetMap(new Map());
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const assetIndex = useMemo(() => {
    return new Map(assets.map((asset) => [asset.id, asset]));
  }, [assets]);

  const playerAsset = useMemo(() => {
    return (
      assetIndex.get("ast_9ef30d2e") ?? // npc_player_avatar_a (elf samurai)
      assetIndex.get("ast_53e87e9f") ?? // npc_blocky_a (fallback)
      null
    );
  }, [assetIndex]);

  const resolveEntityAsset = useCallback(
    (entity: WorldEntityView) => {
      const candidate = readEntityAssetId(entity);
      if (candidate && assetIndex.has(candidate)) {
        return assetIndex.get(candidate) ?? null;
      }
      const fallbackId = DEFAULT_ASSET_BY_ENTITY[entity.type];
      if (fallbackId && assetIndex.has(fallbackId)) {
        return assetIndex.get(fallbackId) ?? null;
      }
      return null;
    },
    [assetIndex]
  );

  const resolveInteractableAsset = useCallback(
    (entry: InteractableDefinition) => {
      // First check if there's an integrated asset linked to this POI
      const linkedAssetId = poiToAssetMap.get(entry.id);
      if (linkedAssetId && assetIndex.has(linkedAssetId)) {
        return assetIndex.get(linkedAssetId) ?? null;
      }
      // Fall back to the hardcoded alias
      const candidate = resolveAssetAlias(entry.assetId ?? null);
      if (candidate && assetIndex.has(candidate)) {
        return assetIndex.get(candidate) ?? null;
      }
      // Final fallback to default asset for this kind
      const fallbackId = DEFAULT_ASSET_BY_INTERACTABLE[entry.kind];
      if (fallbackId && assetIndex.has(fallbackId)) {
        return assetIndex.get(fallbackId) ?? null;
      }
      return null;
    },
    [assetIndex, poiToAssetMap]
  );

  const sceneEntities = useMemo(() => {
    if (activeScene !== "hub") {
      return [];
    }
    return buildSceneEntities(layout?.entities ?? [], assets);
  }, [activeScene, layout, assets]);

  useEffect(() => {
    if (!initialPlayerPosition) {
      return;
    }
    playerPosition.current.set(
      initialPlayerPosition.x,
      initialPlayerPosition.y ?? baseHeight,
      initialPlayerPosition.z
    );
    verticalVelocity.current = 0;
    playerRef.current?.position.copy(playerPosition.current);
  }, [
    initialPlayerPosition?.x,
    initialPlayerPosition?.y,
    initialPlayerPosition?.z,
    baseHeight,
  ]);

  useEffect(() => {
    const paths = [HUB_PROPS_GLB, ...Object.values(INTERIOR_GLBS)];
    paths.forEach((path) => {
      if (!path) {
        return;
      }
      useGLTF.clear(normalizeAssetPath(path));
    });
  }, [activeScene]);

  const lootInteractables = useMemo((): InteractableDefinition[] => {
    return lootCrates.map((crate) => ({
      id: crate.id,
      kind: "loot",
      label: "Loot Crate",
      position: [crate.position.x, crate.position.y, crate.position.z],
      approachRadius: 0.8,
      assetId: "crate_reward",
    }));
  }, [lootCrates]);

  const interactables = useMemo(() => {
    if (activeScene === "hub") {
      return [
        ...HUB_POIS,
        ...HUB_NPCS,
        ...HUB_GATES,
        ...HUB_PORTALS,
        ...HUB_SCENE_PORTALS,
        ...lootInteractables,
      ];
    }
    const interiorPois = INTERIOR_POIS[activeScene] ?? [];
    const interiorPortals = INTERIOR_PORTALS[activeScene] ?? [];
    return [...interiorPois, ...interiorPortals];
  }, [activeScene, lootInteractables]);

  const interactableMap = useMemo(() => {
    const next = new Map<string, InteractableDefinition>();
    interactables.forEach((entry) => next.set(entry.id, entry));
    return next;
  }, [interactables]);

  const isInterior = activeScene !== "hub";
  const interiorConfig = interiorConfigs[activeScene];
  const playerRadius = 0.35;

  const deckTier = progression?.deck?.deckTier ?? 0;
  const streetdeckOwned = progression?.deck?.streetdeckOwned ?? false;
  const missionBoardId = "poi_mission_board";
  const missionBoard = HUB_POIS.find((entry) => entry.id === missionBoardId);

  const canActivate = (entry: InteractableDefinition) => {
    if (restrictToMissionBoard && entry.id !== missionBoardId) {
      return false;
    }
    if (entry.requiresStreetdeck && !streetdeckOwned) {
      return false;
    }
    if (typeof entry.requiredDeckTier === "number" && deckTier < entry.requiredDeckTier) {
      return false;
    }
    return true;
  };

  const clampToSceneBounds = useCallback(
    (position: Vector3) => {
      const bounds = sceneBounds[activeScene];
      position.x = Math.min(bounds.maxX, Math.max(bounds.minX, position.x));
      position.z = Math.min(bounds.maxZ, Math.max(bounds.minZ, position.z));
      return position;
    },
    [activeScene]
  );

  const colliders = useMemo(() => {
    if (activeScene === "hub") {
      return buildHubColliders();
    }
    return buildInteriorColliders(activeScene);
  }, [activeScene]);

  const cameraBounds = useMemo(() => {
    // Use tighter bounds for diorama board view (9x7 hex grid)
    if (USE_DIORAMA_BOARD && activeScene === "hub") {
      return {
        minX: -8,
        maxX: 8,
        minZ: -6,
        maxZ: 6,
      };
    }
    const bounds = sceneBounds[activeScene];
    const padding = activeScene === "hub" ? 1.5 : 1.0;
    return {
      minX: bounds.minX + padding,
      maxX: bounds.maxX - padding,
      minZ: bounds.minZ + padding,
      maxZ: bounds.maxZ - padding,
    };
  }, [activeScene]);

  const allowPositionPersist = activeScene === "hub";

  // Camera mode toggle (C key)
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
      if (mode !== "world" || shouldIgnoreTarget(event) || event.repeat) return;
      if (event.code === "KeyC") {
        event.preventDefault();
        // C cycles through all camera modes: follow → isometric → firstperson → follow
        setCameraMode((prev) => {
          if (prev === "follow") return "isometric";
          if (prev === "isometric") return "firstperson";
          return "follow";
        });
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode]);

  // Edit mode toggle - saves positions to localStorage when exiting
  const handleEditToggle = useCallback(() => {
    setEditMode((prev) => {
      // If disabling edit mode, save all positions to localStorage
      if (prev.enabled && prev.objects.size > 0) {
        const overrides: Record<string, {
          position: [number, number, number];
          rotation: [number, number, number];
          scale: number | [number, number, number];
        }> = {};

        prev.objects.forEach((obj, id) => {
          overrides[id] = {
            position: obj.position,
            rotation: obj.rotation,
            scale: obj.scale,
          };
        });

        try {
          localStorage.setItem(EDIT_OVERRIDES_KEY, JSON.stringify(overrides));
          setSavedOverrides(new Map(Object.entries(overrides)));
          console.log("[EditMode] Saved", prev.objects.size, "object positions");
        } catch (err) {
          console.warn("[EditMode] Failed to save overrides:", err);
        }
      }

      return { ...prev, enabled: !prev.enabled, selectedId: null };
    });
  }, []);

  // Edit mode keyboard shortcuts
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
      if (shouldIgnoreTarget(event) || event.repeat) return;

      // Y toggles edit mode (uses handleEditToggle to save positions on exit)
      if (event.code === "KeyY") {
        event.preventDefault();
        handleEditToggle();
        return;
      }

      // Only handle transform mode keys when edit mode is enabled
      if (!editMode.enabled) return;

      // G for translate/move (like Blender) - doesn't conflict with WASD
      if (event.code === "KeyG") {
        event.preventDefault();
        setEditMode((prev) => ({ ...prev, transformMode: "translate" }));
      }
      // R for rotate (like Blender)
      if (event.code === "KeyR" && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        setEditMode((prev) => ({ ...prev, transformMode: "rotate" }));
      }
      // T for scale (avoids S which is used for movement)
      if (event.code === "KeyT" && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        setEditMode((prev) => ({ ...prev, transformMode: "scale" }));
      }
      // Escape to deselect
      if (event.code === "Escape") {
        setEditMode((prev) => ({ ...prev, selectedId: null }));
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editMode.enabled, handleEditToggle]);

  const handleEditModeSet = useCallback((transformMode: TransformMode) => {
    setEditMode((prev) => ({ ...prev, transformMode }));
  }, []);

  const handleEditSelect = useCallback((id: string) => {
    setEditMode((prev) => ({ ...prev, selectedId: id }));
  }, []);

  const handleTransformChange = useCallback((
    id: string,
    position: [number, number, number],
    rotation: [number, number, number],
    scale: [number, number, number]
  ) => {
    setEditMode((prev) => {
      const objects = new Map(prev.objects);
      const existing = objects.get(id);
      if (existing) {
        objects.set(id, { ...existing, position, rotation, scale });
      }
      return { ...prev, objects };
    });
  }, []);

  const handleEditExport = useCallback(() => {
    const exportData: Record<string, {
      position: [number, number, number];
      rotation: [number, number, number];
      scale: number | [number, number, number];
    }> = {};

    editMode.objects.forEach((obj, id) => {
      exportData[id] = {
        position: obj.position,
        rotation: obj.rotation,
        scale: obj.scale,
      };
    });

    console.log("=== EDIT MODE EXPORT ===");
    console.log(JSON.stringify(exportData, null, 2));
    console.log("========================");

    // Also copy to clipboard if available
    if (navigator.clipboard) {
      navigator.clipboard.writeText(JSON.stringify(exportData, null, 2))
        .then(() => console.log("Copied to clipboard!"))
        .catch((err) => console.warn("Failed to copy:", err));
    }
  }, [editMode.objects]);

  const handleEditReset = useCallback(() => {
    setEditMode((prev) => ({
      ...prev,
      objects: new Map(originalTransforms.current),
      selectedId: null,
    }));
  }, []);

  // Initialize editable objects when edit mode is enabled
  useEffect(() => {
    if (!editMode.enabled) return;
    if (editMode.objects.size > 0) return; // Already initialized

    const objects = new Map<string, EditableObjectData>();

    // Helper to apply saved override if exists
    const applyOverride = (data: EditableObjectData): EditableObjectData => {
      const override = savedOverrides.get(data.id);
      if (override) {
        return {
          ...data,
          position: override.position,
          rotation: override.rotation,
          scale: override.scale,
        };
      }
      return data;
    };

    // Add buildings
    HUB_BUILDINGS.forEach((building) => {
      const data: EditableObjectData = {
        id: building.id,
        type: "building",
        position: building.position,
        rotation: [0, building.rotation, 0],
        scale: building.scale,
        label: building.id.replace("bld_hub_", "").replace("_a", ""),
      };
      objects.set(building.id, applyOverride(data));
    });

    // Add interactables (terminals, NPCs)
    interactables.forEach((entry) => {
      if (entry.kind === "terminal" || entry.kind === "npc") {
        const asset = resolveInteractableAsset(entry);
        const assetScale = asset?.scale ?? 1;
        const renderScale = entry.kind === "terminal" ? 2.8 : 1;
        const effectiveHeight = assetScale * renderScale;
        const yOffset = effectiveHeight / 2;

        const data: EditableObjectData = {
          id: entry.id,
          type: entry.kind as "terminal" | "npc",
          position: [entry.position[0], entry.position[1] + yOffset, entry.position[2]],
          rotation: [0, 0, 0],
          scale: renderScale,
          label: entry.label,
        };
        objects.set(entry.id, applyOverride(data));
      }
    });

    // Add street lights
    const lightPositions = [
      [-8, 0, -8], [8, 0, -8], [-8, 0, 8], [8, 0, 8],
      [-12, 0, 0], [12, 0, 0], [0, 0, -12], [0, 0, 12],
    ];
    lightPositions.forEach((pos, i) => {
      const data: EditableObjectData = {
        id: `streetlight_${i}`,
        type: "light",
        position: pos as [number, number, number],
        rotation: [0, 0, 0],
        scale: 1,
        label: `Light ${i + 1}`,
      };
      objects.set(data.id, applyOverride(data));
    });

    // Store originals for reset (without overrides)
    originalTransforms.current = new Map(objects);

    setEditMode((prev) => ({ ...prev, objects }));
  }, [editMode.enabled, editMode.objects.size, interactables, resolveInteractableAsset, savedOverrides]);

  useEffect(() => {
    const resetInput = () => {
      inputState.current.forward = false;
      inputState.current.back = false;
      inputState.current.left = false;
      inputState.current.right = false;
      inputState.current.sprint = false;
      inputState.current.rotateLeft = false;
      inputState.current.rotateRight = false;
      jumpQueued.current = false;
    };

    const shouldIgnoreTarget = (event: KeyboardEvent) => {
      const target = event.target;
      if (!target || !(target instanceof HTMLElement)) {
        return false;
      }
      const tagName = target.tagName.toLowerCase();
      return (
        tagName === "input" ||
        tagName === "textarea" ||
        tagName === "select" ||
        target.isContentEditable
      );
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (mode !== "world" || shouldIgnoreTarget(event)) {
        return;
      }
      if (event.repeat) {
        return;
      }

      // Hex-based movement with arrow keys (Card Hunter style)
      if (useHexMovement && !editMode.enabled) {
        let hexDirection: WASDDirection | null = null;
        switch (event.code) {
          case "ArrowUp":
            hexDirection = "forward";
            break;
          case "ArrowDown":
            hexDirection = "back";
            break;
          case "ArrowLeft":
            hexDirection = "left";
            break;
          case "ArrowRight":
            hexDirection = "right";
            break;
        }
        if (hexDirection) {
          event.preventDefault();
          hexMovementRef.current?.moveInDirection(hexDirection);
          return;
        }
      }

      // Traditional continuous movement (fallback)
      switch (event.code) {
        case "KeyW":
          inputState.current.forward = true;
          break;
        case "KeyS":
          inputState.current.back = true;
          break;
        case "KeyA":
          inputState.current.left = true;
          break;
        case "KeyD":
          inputState.current.right = true;
          break;
        case "KeyQ":
          inputState.current.rotateLeft = true;
          break;
        case "KeyE":
          inputState.current.rotateRight = true;
          break;
        case "Space":
          event.preventDefault();
          jumpQueued.current = true;
          break;
        case "ShiftLeft":
        case "ShiftRight":
          inputState.current.sprint = true;
          break;
        case "KeyR":
          // Toggle camera-relative movement
          if (USE_DIORAMA_BOARD && activeScene === "hub") {
            event.preventDefault();
            setCameraRelativeMovement(prev => !prev);
          }
          break;
        default:
          break;
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (mode !== "world" || shouldIgnoreTarget(event)) {
        return;
      }
      switch (event.code) {
        case "KeyW":
          inputState.current.forward = false;
          break;
        case "KeyS":
          inputState.current.back = false;
          break;
        case "KeyA":
          inputState.current.left = false;
          break;
        case "KeyD":
          inputState.current.right = false;
          break;
        case "KeyQ":
          inputState.current.rotateLeft = false;
          break;
        case "KeyE":
          inputState.current.rotateRight = false;
          break;
        case "ShiftLeft":
        case "ShiftRight":
          inputState.current.sprint = false;
          break;
        default:
          break;
      }
    };

    if (mode !== "world") {
      resetInput();
      return;
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      resetInput();
    };
  }, [mode]);

  const syncPlayerPosition = useCallback(
    (position: Vector3, persist: boolean) => {
      playerPosition.current.copy(position);
      playerRef.current?.position.copy(playerPosition.current);
      playerTarget.current = null;
      pendingActivation.current = null;
      positionDirty.current = false;
      verticalVelocity.current = 0;
      if (persist && onPlayerPositionChange) {
        onPlayerPositionChange({
          x: playerPosition.current.x,
          y: playerPosition.current.y,
          z: playerPosition.current.z,
        });
      }
    },
    [onPlayerPositionChange]
  );

  const enterInterior = useCallback(
    (target: SceneId, spawn?: [number, number, number]) => {
      returnPositionRef.current = playerPosition.current.clone();
      setActiveScene(target);
      setSelectedId(null);
      setHoveredId(null);
      const spawnPoint = spawn ?? [0, baseHeight, 2.5];
      syncPlayerPosition(new Vector3(spawnPoint[0], spawnPoint[1], spawnPoint[2]), false);
    },
    [baseHeight, syncPlayerPosition]
  );

  const handleBuildingActivate = useCallback(
    (id: string) => {
      if (mode !== "world" || editMode.enabled) {
        return;
      }
      const portal = BUILDING_PORTALS[id];
      if (!portal) {
        return;
      }
      enterInterior(portal.target, portal.spawn);
    },
    [editMode.enabled, enterInterior, mode]
  );

  const exitToHub = useCallback(() => {
    const returnPos = returnPositionRef.current ?? new Vector3(0, baseHeight, 0);
    setActiveScene("hub");
    setSelectedId(null);
    setHoveredId(null);
    syncPlayerPosition(returnPos, true);
  }, [baseHeight, syncPlayerPosition]);

  const activate = (entry: InteractableDefinition) => {
    if (!canActivate(entry)) {
      return;
    }
    playerInteractPulse.current = Date.now();
    if ((entry.kind === "terminal" || entry.kind === "npc") && entry.terminalApp) {
      onOpenTerminal(entry.terminalApp);
      return;
    }
    if (entry.kind === "portal" && entry.portalTarget) {
      if (entry.portalTarget === "hub") {
        exitToHub();
      } else {
        enterInterior(entry.portalTarget, entry.portalSpawn);
      }
      return;
    }
    if (entry.kind === "gate") {
      if (entry.spawnPoint) {
        syncPlayerPosition(
          new Vector3(entry.spawnPoint[0], 0.6, entry.spawnPoint[2]),
          true
        );
      }
      return;
    }
    if (entry.kind === "loot") {
      onPickupLoot(entry.id);
    }
  };

  const handleGroundClick = (point: Vector3) => {
    if (mode !== "world" || editMode.enabled) {
      return;
    }
    pendingActivation.current = null;

    // Hex-based click-to-move (Card Hunter style)
    if (useHexMovement) {
      const targetHex = worldToHex({ x: point.x, y: point.y, z: point.z });
      hexMovementRef.current?.moveToHex(targetHex);
      return;
    }

    // Traditional continuous click-to-move (fallback)
    playerTarget.current = clampToSceneBounds(point.clone().setY(baseHeight));
  };

  // Hex movement callbacks
  const handleHexPositionUpdate = useCallback((pos: HexPosition, facing: number) => {
    // Sync player position during hop animation
    playerPosition.current.set(pos.x, pos.y, pos.z);
    hexFacing.current = facing;
    lastMoveDir.current.set(Math.sin(facing), 0, Math.cos(facing));
    playerAnimState.current = "walk";
  }, []);

  const handleHexChange = useCallback((hex: HexCoord) => {
    playerHex.current = hex;
    const worldPos = hexToWorld(hex);
    playerPosition.current.set(worldPos.x, baseHeight, worldPos.z);
    positionDirty.current = true;
    playerAnimState.current = "idle";

    // Notify parent of position change
    if (onPlayerPositionChange) {
      onPlayerPositionChange({
        x: worldPos.x,
        y: baseHeight,
        z: worldPos.z,
      });
    }
  }, [onPlayerPositionChange, baseHeight]);

  const handleHexMovementEvent = useCallback((event: MovementEvent) => {
    if (event.type === "path-start") {
      playerAnimState.current = "walk";
    } else if (event.type === "path-end" || event.type === "path-cancelled") {
      playerAnimState.current = "idle";
    }
  }, []);

  const handleInteractableClick = (entry: InteractableDefinition) => {
    if (mode !== "world" || editMode.enabled) {
      return;
    }
    setSelectedId(entry.id);
    if (entry.kind === "terminal") {
      pendingActivation.current = null;
      playerTarget.current = null;
      activate(entry);
      return;
    }
    if (!canActivate(entry)) {
      return;
    }
    const target = new Vector3(entry.position[0], baseHeight, entry.position[2]);
    const distance = playerPosition.current.distanceTo(target);
    if (distance <= entry.approachRadius) {
      activate(entry);
      return;
    }
    pendingActivation.current = entry.id;
    playerTarget.current = clampToSceneBounds(target);
  };

  return (
    <div className="world-scene world-scene--full">
      <Canvas
        camera={{ position: [15, 18, 15], fov: 50 }}
        gl={{
          antialias: true,
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: 1.2,
          outputColorSpace: SRGBColorSpace,
        }}
      >
        <color attach="background" args={["#0f1216"]} />
        <fog attach="fog" args={["#0f1216", 15, 60]} />
        <ambientLight intensity={isInterior ? 0.9 : 0.7} />
        <directionalLight
          position={[12, 18, 6]}
          intensity={isInterior ? 0.7 : 1.2}
          castShadow={false}
        />
        {/* Secondary fill light for better ambient feel */}
        <directionalLight
          position={[-8, 10, -4]}
          intensity={0.3}
          color="#6080a0"
        />
        {isInterior && interiorConfig ? (
          <pointLight
            position={[0, 2.6, 0]}
            intensity={1.2}
            distance={12}
            decay={2}
            color={interiorConfig.light}
          />
        ) : null}
        {activeScene === "hub" && missionBoard ? (
          <MissionBoardBeacon
            enabled={restrictToMissionBoard}
            position={missionBoard.position}
          />
        ) : null}
        {activeScene === "hub" ? (
          USE_DIORAMA_BOARD ? (
            /* Card Hunter-style diorama board (Phase 7) */
            <HubBoardScene
              playerHex={playerHex.current}
              playerPosition={{
                x: playerPosition.current.x,
                y: playerPosition.current.y,
                z: playerPosition.current.z,
              }}
              playerFacing={useHexMovement ? hexFacing.current : facingFromDirection({ x: lastMoveDir.current.x, z: lastMoveDir.current.z })}
              playerAnimState={toEntityAnimState(playerAnimState.current)}
              playerVisible={effectiveCameraMode !== "firstperson"}
              onHexClick={(coord) => {
                if (mode !== "world" || editMode.enabled) return;
                hexMovementRef.current?.moveToHex(coord);
              }}
              onNPCClick={(npcId) => {
                if (mode !== "world" || editMode.enabled) return;
                // Find NPC interactable and trigger interaction
                const npcEntry = interactables.find((e) => e.id === npcId);
                if (npcEntry) {
                  handleInteractableClick(npcEntry);
                }
              }}
              onPortalClick={(portalId, targetBoardId) => {
                if (mode !== "world" || editMode.enabled) return;
                // TODO: Implement combat board transition in Phase 8
                console.log(`[HubBoard] Combat portal clicked: ${portalId} -> ${targetBoardId}`);
              }}
              showGrid={true}
              npcsInteractive={mode === "world" && !editMode.enabled}
            />
          ) : (
            /* Original hub rendering */
            <>
              <HubGridFloor />
              <Suspense fallback={null}>
                <HubProps />
              </Suspense>
              <HubCityGeometry
                editMode={editMode}
                editableRefs={editableRefs}
                onEditSelect={handleEditSelect}
                savedOverrides={savedOverrides}
                onBuildingActivate={handleBuildingActivate}
                interactionEnabled={mode === "world"}
              />
              {/* Invisible ground plane for click detection */}
              <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, -0.01, 0]}
                onPointerUp={(event) => {
                  if (mode !== "world") {
                    return;
                  }
                  if (event.button !== 0) {
                    return;
                  }
                  event.stopPropagation();
                  handleGroundClick(event.point);
                }}
              >
                <planeGeometry args={[200, 200]} />
                <meshStandardMaterial color="#0a0e12" transparent opacity={0} />
              </mesh>
            </>
          )
        ) : (
          <>
            {INTERIOR_GLBS[activeScene] ? (
              <Suspense fallback={<InteriorShell scene={activeScene} />}>
                <InteriorMesh scene={activeScene} />
              </Suspense>
            ) : (
              <InteriorShell
                scene={activeScene}
                onGroundClick={(event) => {
                  if (mode !== "world") {
                    return;
                  }
                  const pointerEvent = event as { stopPropagation?: () => void; point?: Vector3 };
                  const buttonEvent = event as { button?: number };
                  if (typeof buttonEvent.button === "number" && buttonEvent.button !== 0) {
                    return;
                  }
                  pointerEvent.stopPropagation?.();
                  if (pointerEvent?.point) {
                    handleGroundClick(pointerEvent.point);
                  }
                }}
              />
            )}
            {INTERIOR_GLBS[activeScene] ? (
              <InteriorGround
                scene={activeScene}
                onGroundClick={(event) => {
                  if (mode !== "world") {
                    return;
                  }
                  const pointerEvent = event as { stopPropagation?: () => void; point?: Vector3 };
                  const buttonEvent = event as { button?: number };
                  if (typeof buttonEvent.button === "number" && buttonEvent.button !== 0) {
                    return;
                  }
                  pointerEvent.stopPropagation?.();
                  if (pointerEvent?.point) {
                    handleGroundClick(pointerEvent.point);
                  }
                }}
              />
            ) : null}
          </>
        )}

        {/* Skip scene dressing when diorama board is active for hub */}
        {!(USE_DIORAMA_BOARD && activeScene === "hub") && (
          <SceneDressing scene={activeScene} />
        )}

        {/* Skip old entity rendering when diorama board is active for hub */}
        {!(USE_DIORAMA_BOARD && activeScene === "hub") && sceneEntities.map((entity) => {
          const fallbackKind: FallbackKind =
            entity.type === "marker"
              ? "marker"
              : entity.type === "unknown"
                ? "prop"
                : entity.type;
          const asset = resolveEntityAsset(entity);
          const scaleMultiplier = entity.scale ?? 1;
          const transformScale = entity.transform.scale;
          const scale: [number, number, number] = [
            transformScale.x * scaleMultiplier,
            transformScale.y * scaleMultiplier,
            transformScale.z * scaleMultiplier,
          ];
          return (
            <AssetMesh
              key={entity.id}
              asset={asset}
              fallbackKind={fallbackKind}
              position={[
                entity.transform.position.x,
                entity.transform.position.y,
                entity.transform.position.z,
              ]}
              rotation={[
                entity.transform.rotation.x,
                entity.transform.rotation.y,
                entity.transform.rotation.z,
              ]}
              scale={scale}
              color={entity.color}
            />
          );
        })}

        {/* Skip old interactables when diorama board is active for hub */}
        {!(USE_DIORAMA_BOARD && activeScene === "hub") && interactables.map((entry) => {
          const isHovered = hoveredId === entry.id;
          const isSelected = selectedId === entry.id;
          const isEditSelected = editMode.enabled && editMode.selectedId === entry.id;
          const locked = !canActivate(entry);
          const highlightColor = locked ? "#8a2e2e" : "#2a7b7c";
          const labelText = locked ? `${entry.label} (Locked)` : entry.label;
          const fallbackKind: FallbackKind =
            entry.kind === "terminal"
              ? "terminal"
              : entry.kind === "portal"
                ? "portal"
                : entry.kind;
          const asset = resolveInteractableAsset(entry);
          // Models have centered origins - offset Y by half height to sit on floor
          // NPCs: use manifest scale (1.65-1.8), Terminals: scale up to 2.5-3.0
          const assetScale = asset?.scale ?? 1;
          const renderScale = entry.kind === "terminal" ? 2.8 : 1;
          const effectiveHeight = assetScale * renderScale;
          const yOffset = entry.kind === "npc" || entry.kind === "terminal"
            ? effectiveHeight / 2
            : entry.kind === "portal" ? 1.2 : 0;
          const meshOffset: [number, number, number] = [0, yOffset, 0];
          const MeshComponent =
            entry.kind === "npc" ? AnimatedAssetMesh : AssetMesh;
          // Apply saved position overrides
          const override = savedOverrides.get(entry.id);
          const entryPosition = override?.position ?? entry.position;

          // Use standee rendering for NPCs when enabled
          const useStandeeForNPC = USE_STANDEE_RENDERING && entry.kind === "npc";

          return (
            <group
              key={entry.id}
              position={entryPosition}
              ref={(ref) => {
                if (ref) editableRefs.current.set(entry.id, ref);
              }}
            >
              {useStandeeForNPC ? (
                <NPCStandee
                  name={entry.label}
                  position={{ x: 0, y: meshOffset[1], z: 0 }}
                  facing={0}
                  animationState="idle"
                  isHovered={isHovered && !editMode.enabled}
                  isSelected={isSelected && !editMode.enabled}
                  tintColor={isEditSelected ? "#ffaa00" : locked ? "#4b2d2d" : "#888888"}
                  onClick={() => {
                    if (mode !== "world") return;
                    if (editMode.enabled) {
                      handleEditSelect(entry.id);
                      return;
                    }
                    handleInteractableClick(entry);
                  }}
                  onPointerEnter={() => {
                    if (mode !== "world" || editMode.enabled) return;
                    setHoveredId(entry.id);
                  }}
                  onPointerLeave={() => {
                    if (mode !== "world" || editMode.enabled) return;
                    setHoveredId((current) => (current === entry.id ? null : current));
                  }}
                />
              ) : (
                <MeshComponent
                  asset={asset}
                  fallbackKind={fallbackKind}
                  scale={renderScale}
                  position={meshOffset}
                  color={isEditSelected ? "#ffaa00" : locked ? "#4b2d2d" : "#2f3b44"}
                  onPointerOver={(event) => {
                    if (mode !== "world" || editMode.enabled) return;
                    event.stopPropagation();
                    setHoveredId(entry.id);
                  }}
                  onPointerOut={(event) => {
                    if (mode !== "world" || editMode.enabled) return;
                    event.stopPropagation();
                    setHoveredId((current) => (current === entry.id ? null : current));
                  }}
                  onPointerUp={(event) => {
                    if (mode !== "world") return;
                    if (event.button !== 0) return;
                    event.stopPropagation();
                    if (editMode.enabled) {
                      handleEditSelect(entry.id);
                      return;
                    }
                    handleInteractableClick(entry);
                  }}
                />
              )}
              {/* Edit mode selection ring */}
              {isEditSelected && (
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
                  <ringGeometry args={[0.9, 1.2, 32]} />
                  <meshBasicMaterial color="#ffff00" transparent opacity={0.6} />
                </mesh>
              )}
              {/* Normal hover/select ring (hide in edit mode and when using standees for NPCs) */}
              {!useStandeeForNPC && !editMode.enabled && (isHovered || isSelected) && (
                <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
                  <ringGeometry args={[0.55, 0.8, 32]} />
                  <meshStandardMaterial color={highlightColor} />
                </mesh>
              )}
              {/* Label tooltip (standees handle their own labels) */}
              {!useStandeeForNPC && !editMode.enabled && (isHovered || isSelected) && (
                <Html position={[0, 1.3, 0]} center>
                  <div className="world-tooltip">{labelText}</div>
                </Html>
              )}
            </group>
          );
        })}

        {/* TransformControls for edit mode - attaches to selected object */}
        {editMode.enabled && editMode.selectedId && editableRefs.current.get(editMode.selectedId) && (
          <TransformControls
            object={editableRefs.current.get(editMode.selectedId)!}
            mode={editMode.transformMode}
            size={1.0}
            onMouseUp={() => {
              const ref = editableRefs.current.get(editMode.selectedId!);
              if (ref) {
                const pos = ref.position;
                const rot = ref.rotation;
                const scl = ref.scale;
                handleTransformChange(
                  editMode.selectedId!,
                  [pos.x, pos.y, pos.z],
                  [rot.x, rot.y, rot.z],
                  [scl.x, scl.y, scl.z]
                );
              }
            }}
          />
        )}

        {/* Hex-based movement controller (Card Hunter style) */}
        {useHexMovement && (
          <HexMovementController
            ref={hexMovementRef}
            initialHex={playerHex.current}
            bounds={hubBounds}
            enabled={mode === "world" && !editMode.enabled}
            cameraYawRef={cameraRelativeMovement ? cameraYaw : undefined}
            cameraMode={effectiveCameraMode === "isometric" ? "isometric" : "thirdperson"}
            onPositionUpdate={handleHexPositionUpdate}
            onHexChange={handleHexChange}
            onEvent={handleHexMovementEvent}
          />
        )}

        {/* Traditional continuous movement frame driver */}
        {!useHexMovement && (
          <WorldFrameDriver
            mode={mode}
            editModeEnabled={editMode.enabled}
            playerRef={playerRef}
            playerPosition={playerPosition}
            playerTarget={playerTarget}
            lastMoveDir={lastMoveDir}
            animationState={playerAnimState}
            interactPulse={playerInteractPulse}
            inputState={inputState}
            cameraYaw={cameraYaw}
            jumpQueued={jumpQueued}
            verticalVelocity={verticalVelocity}
            baseHeight={baseHeight}
            positionDirty={positionDirty}
            pendingActivation={pendingActivation}
            interactableMap={interactableMap}
            colliders={colliders}
            playerRadius={playerRadius}
            clampToBounds={clampToSceneBounds}
            allowPositionPersist={allowPositionPersist}
            onPlayerPositionChange={onPlayerPositionChange}
            onActivate={activate}
          />
        )}
        {effectiveCameraMode === "firstperson" ? (
          <FirstPersonCamera
            mode={mode}
            playerPosition={playerPosition}
            cameraYaw={cameraYaw}
            inputState={inputState}
          />
        ) : effectiveCameraMode === "follow" ? (
          <FollowCamera
            mode={mode}
            playerPosition={playerPosition}
            cameraYaw={cameraYaw}
            inputState={inputState}
            cameraBounds={cameraBounds}
          />
        ) : (
          <IsometricCamera
            mode={mode}
            focusTarget={playerPosition}
            cameraBounds={cameraBounds}
            onYawChange={(yaw) => {
              cameraYaw.current = yaw;
            }}
          />
        )}

        {mode === "terminal" && activeTerminalApp ? (
          <CyberdeckScreen
            terminalApp={activeTerminalApp}
            onClose={onCloseTerminal ?? (() => {})}
          />
        ) : null}

        {/* Cyberdeck frame for hub board view (Phase 7.5) */}
        {USE_DIORAMA_BOARD && mode === "world" && activeScene === "hub" && (
          <HubCyberdeckFrame
            locationName="Hub Plaza"
            locationSubtitle="Urban District"
            visible={true}
          />
        )}

        {/* Player rendering - toggle between 3D mesh and 2D standee */}
        {/* Skip when using DioramaBoard for hub - player rendered inside HubBoardScene */}
        {!(USE_DIORAMA_BOARD && activeScene === "hub") && (
          USE_STANDEE_RENDERING ? (
            <PlayerStandee
              position={playerPosition.current}
              facing={useHexMovement ? hexFacing.current : facingFromDirection({ x: lastMoveDir.current.x, z: lastMoveDir.current.z })}
              animationState={toEntityAnimState(playerAnimState.current)}
              visible={effectiveCameraMode !== "firstperson"}
              tintColor="#7dd6d1"
            />
          ) : (
            <>
              <AssetMesh
                ref={playerRef}
                asset={playerAsset}
                fallbackKind="player"
                position={[playerPosition.current.x, playerPosition.current.y, playerPosition.current.z]}
                scale={1}
                color="#7dd6d1"
                visible={effectiveCameraMode !== "firstperson"}
              />
              <CharacterAnimator
                meshRef={playerRef}
                stateRef={playerAnimState}
                anchorPosition={playerPosition}
              />
            </>
          )
        )}

        {import.meta.env.DEV ? <Stats /> : null}
      </Canvas>
      <AmbientAudio enabled={mode === "world"} scene={activeScene} />
      {mode === "world" && (
        <div className="world-scene__top-controls">
          {/* Hide camera toggle when diorama board is active - forced isometric */}
          {!(USE_DIORAMA_BOARD && activeScene === "hub") && (
            <div className="world-scene__camera-toggle">
              <button
                className={`camera-toggle-btn ${cameraMode === "follow" ? "camera-toggle-btn--active" : ""}`}
                onClick={() => setCameraMode("follow")}
                title="Follow Camera (C)"
              >
                Follow
              </button>
              <button
                className={`camera-toggle-btn ${cameraMode === "isometric" ? "camera-toggle-btn--active" : ""}`}
                onClick={() => setCameraMode("isometric")}
                title="Isometric Camera (C)"
              >
                Isometric
              </button>
              <button
                className={`camera-toggle-btn ${cameraMode === "firstperson" ? "camera-toggle-btn--active" : ""}`}
                onClick={() => setCameraMode("firstperson")}
                title="First Person (C)"
              >
                First Person
              </button>
            </div>
          )}
          {/* Hide edit mode when diorama board is active */}
          {!(USE_DIORAMA_BOARD && activeScene === "hub") && (
            <EditModeUI
              editMode={editMode}
              onToggleEdit={handleEditToggle}
              onSetMode={handleEditModeSet}
              onExport={handleEditExport}
              onReset={handleEditReset}
            />
          )}
        </div>
      )}
      {/* Hub Board HUD - shown when diorama board is active */}
      {USE_DIORAMA_BOARD && activeScene === "hub" && mode === "world" && (
        <HubBoardHUD
          playerPosition={{
            x: playerPosition.current.x,
            z: playerPosition.current.z,
          }}
          interactionsEnabled={!editMode.enabled}
          cameraRelativeMovement={cameraRelativeMovement}
        />
      )}
    </div>
  );
};

export default WorldScene;
