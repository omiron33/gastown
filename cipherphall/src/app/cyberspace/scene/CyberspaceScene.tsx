// src/app/cyberspace/scene/CyberspaceScene.tsx
// Main 3D scene for the cyberspace hacking minigame

import { Suspense, useMemo, useCallback } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, PerspectiveCamera, Environment, Stars } from "@react-three/drei";
import * as THREE from "three";
import type { CyberRunState, CyberNode, ICEInstance, NodeConnection } from "../types";
import { GridFloor } from "./GridFloor";
import { CyberNodeMesh, NodeConnectionLine } from "./CyberNodeMesh";
import { ICEEntity } from "./ICEEntity";
import { PlayerAvatar } from "./PlayerAvatar";

type CyberspaceSceneProps = {
  runState: CyberRunState;
  selectedNodeId: string | null;
  selectedIceId: string | null;
  hoveredNodeId: string | null;
  hoveredIceId: string | null;
  targetingMode: boolean;
  validTargets: string[];
  onNodeClick: (nodeId: string) => void;
  onNodeHover: (nodeId: string | null) => void;
  onIceClick: (iceId: string) => void;
  onIceHover: (iceId: string | null) => void;
};

export function CyberspaceScene({
  runState,
  selectedNodeId,
  selectedIceId,
  hoveredNodeId,
  hoveredIceId,
  targetingMode,
  validTargets,
  onNodeClick,
  onNodeHover,
  onIceClick,
  onIceHover,
}: CyberspaceSceneProps) {
  // Convert Map to arrays for rendering
  const nodes = useMemo(() => {
    return Array.from(runState.nodes.values());
  }, [runState.nodes]);

  const iceList = useMemo(() => {
    return Array.from(runState.ice.values());
  }, [runState.ice]);

  // Calculate camera target
  const cameraTarget = useMemo(() => {
    const playerPos = runState.player.position;
    return new THREE.Vector3(playerPos.x, playerPos.y, playerPos.z);
  }, [runState.player.position]);

  return (
    <Canvas
      style={{ background: "#000011" }}
      gl={{ antialias: true }}
    >
      <Suspense fallback={null}>
        <CyberspaceSceneContent
          nodes={nodes}
          iceList={iceList}
          connections={runState.connections}
          player={runState.player}
          playerNodeId={runState.player.currentNodeId}
          selectedNodeId={selectedNodeId}
          selectedIceId={selectedIceId}
          hoveredNodeId={hoveredNodeId}
          hoveredIceId={hoveredIceId}
          targetingMode={targetingMode}
          validTargets={validTargets}
          cameraTarget={cameraTarget}
          onNodeClick={onNodeClick}
          onNodeHover={onNodeHover}
          onIceClick={onIceClick}
          onIceHover={onIceHover}
        />
      </Suspense>
    </Canvas>
  );
}

// Inner scene content
type SceneContentProps = {
  nodes: CyberNode[];
  iceList: ICEInstance[];
  connections: NodeConnection[];
  player: CyberRunState["player"];
  playerNodeId: string;
  selectedNodeId: string | null;
  selectedIceId: string | null;
  hoveredNodeId: string | null;
  hoveredIceId: string | null;
  targetingMode: boolean;
  validTargets: string[];
  cameraTarget: THREE.Vector3;
  onNodeClick: (nodeId: string) => void;
  onNodeHover: (nodeId: string | null) => void;
  onIceClick: (iceId: string) => void;
  onIceHover: (iceId: string | null) => void;
};

function CyberspaceSceneContent({
  nodes,
  iceList,
  connections,
  player,
  playerNodeId,
  selectedNodeId,
  selectedIceId,
  hoveredNodeId,
  hoveredIceId,
  targetingMode,
  validTargets,
  cameraTarget,
  onNodeClick,
  onNodeHover,
  onIceClick,
  onIceHover,
}: SceneContentProps) {
  // Node position lookup for connections
  const nodePositions = useMemo(() => {
    const lookup = new Map<string, THREE.Vector3>();
    nodes.forEach((node) => {
      lookup.set(node.id, new THREE.Vector3(node.position.x, node.position.y, node.position.z));
    });
    return lookup;
  }, [nodes]);

  const handleNodeHover = useCallback(
    (nodeId: string) => (hovering: boolean) => {
      onNodeHover(hovering ? nodeId : null);
    },
    [onNodeHover]
  );

  const handleIceHover = useCallback(
    (iceId: string) => (hovering: boolean) => {
      onIceHover(hovering ? iceId : null);
    },
    [onIceHover]
  );

  return (
    <>
      {/* Camera */}
      <PerspectiveCamera
        makeDefault
        position={[cameraTarget.x + 15, cameraTarget.y + 15, cameraTarget.z + 15]}
        fov={50}
      />
      <OrbitControls
        target={cameraTarget}
        enableDamping
        dampingFactor={0.05}
        minDistance={5}
        maxDistance={50}
        maxPolarAngle={Math.PI / 2}
      />

      {/* Lighting */}
      <ambientLight intensity={0.3} />
      <pointLight position={[0, 10, 0]} intensity={0.5} color="#00ffff" />
      <directionalLight position={[10, 10, 5]} intensity={0.3} />

      {/* Environment */}
      <Stars
        radius={100}
        depth={50}
        count={2000}
        factor={4}
        saturation={0}
        fade
        speed={0.5}
      />
      <fog attach="fog" args={["#000022", 20, 80]} />

      {/* Grid floor */}
      <GridFloor
        size={100}
        divisions={50}
        primaryColor="#00ffff"
        secondaryColor="#001122"
        pulseSpeed={0.3}
      />

      {/* Node connections */}
      {connections.map((conn) => {
        const fromPos = nodePositions.get(conn.fromNodeId);
        const toPos = nodePositions.get(conn.toNodeId);
        if (!fromPos || !toPos) return null;

        const isActive =
          playerNodeId === conn.fromNodeId ||
          playerNodeId === conn.toNodeId;

        return (
          <NodeConnectionLine
            key={`${conn.fromNodeId}-${conn.toNodeId}`}
            from={fromPos}
            to={toPos}
            isLocked={conn.isLocked}
            isActive={isActive}
          />
        );
      })}

      {/* Nodes */}
      {nodes.map((node) => (
        <CyberNodeMesh
          key={node.id}
          node={node}
          isSelected={selectedNodeId === node.id}
          isHovered={hoveredNodeId === node.id}
          isTargetable={targetingMode && validTargets.includes(node.id)}
          isPlayerNode={playerNodeId === node.id}
          onClick={() => onNodeClick(node.id)}
          onHover={handleNodeHover(node.id)}
        />
      ))}

      {/* ICE entities */}
      {iceList.map((ice) => (
        <ICEEntity
          key={ice.id}
          ice={ice}
          isSelected={selectedIceId === ice.id}
          isTargetable={targetingMode && validTargets.includes(ice.id)}
          onClick={() => onIceClick(ice.id)}
          onHover={handleIceHover(ice.id)}
        />
      ))}

      {/* Player avatar */}
      <PlayerAvatar player={player} />
    </>
  );
}

// Standalone scene wrapper for preview/testing
export function CyberspaceScenePreview() {
  // Create mock state for preview
  const mockState = useMemo((): CyberRunState => {
    const nodes = new Map<string, CyberNode>();
    const ice = new Map<string, ICEInstance>();

    // Create some test nodes
    const testNodes: CyberNode[] = [
      {
        id: "node_entry",
        type: "entry",
        position: { x: 0, y: 0, z: 0 },
        state: "active",
        label: "Entry Point",
        guardingIceIds: [],
        isObjective: false,
        isDiscovered: true,
      },
      {
        id: "node_data_1",
        type: "data",
        position: { x: 3, y: 0, z: 2 },
        state: "active",
        label: "Data Cache",
        dataValue: 500,
        guardingIceIds: ["ice_1"],
        isObjective: false,
        isDiscovered: true,
      },
      {
        id: "node_security",
        type: "security",
        position: { x: -2, y: 0, z: 4 },
        state: "locked",
        label: "Security Node",
        guardingIceIds: [],
        isObjective: false,
        isDiscovered: true,
      },
      {
        id: "node_core",
        type: "core",
        position: { x: 0, y: 1, z: 8 },
        state: "active",
        label: "CORE",
        guardingIceIds: ["ice_2"],
        isObjective: true,
        isDiscovered: true,
      },
    ];

    testNodes.forEach((node) => nodes.set(node.id, node));

    // Create test ICE
    const testIce: ICEInstance[] = [
      {
        id: "ice_1",
        type: "scanner",
        tier: "sentry",
        position: { x: 2, y: 0.5, z: 2 },
        currentNodeId: "node_data_1",
        maxHP: 20,
        currentHP: 20,
        damage: 5,
        armor: 0,
        isActive: true,
        isAlerted: false,
        patrolIndex: 0,
        targetNodeId: null,
        shieldAmount: 0,
        stunTurns: 0,
      },
      {
        id: "ice_2",
        type: "sentinel",
        tier: "guardian",
        position: { x: 1, y: 0.5, z: 7 },
        currentNodeId: "node_core",
        maxHP: 60,
        currentHP: 45,
        damage: 12,
        armor: 5,
        isActive: true,
        isAlerted: true,
        patrolIndex: 0,
        targetNodeId: null,
        shieldAmount: 10,
        stunTurns: 0,
      },
    ];

    testIce.forEach((i) => ice.set(i.id, i));

    return {
      runId: "preview",
      missionId: "test",
      currentTurn: 1,
      currentPhase: "player",
      forcedJackoutTurns: null,
      player: {
        position: { x: 0, y: 0, z: 0 },
        currentNodeId: "node_entry",
        actionPoints: 3,
        maxActionPoints: 3,
        bonusAP: 0,
        integrity: 75,
        maxIntegrity: 100,
        shieldAmount: 0,
        trace: 25,
        traceResistance: 2,
        hackPower: 15,
        buffs: [],
        debuffs: [],
        programs: [],
        maxProgramSlots: 5,
      },
      nodes,
      connections: [
        { fromNodeId: "node_entry", toNodeId: "node_data_1", isLocked: false, lockLevel: 0 },
        { fromNodeId: "node_entry", toNodeId: "node_security", isLocked: true, lockLevel: 1 },
        { fromNodeId: "node_data_1", toNodeId: "node_core", isLocked: false, lockLevel: 0 },
        { fromNodeId: "node_security", toNodeId: "node_core", isLocked: false, lockLevel: 0 },
      ],
      ice,
      objective: "dataHeist",
      objectiveProgress: 0,
      objectiveTarget: 1,
      isComplete: false,
      isVictory: false,
      actionHistory: [],
    };
  }, []);

  return (
    <CyberspaceScene
      runState={mockState}
      selectedNodeId={null}
      selectedIceId={null}
      hoveredNodeId={null}
      hoveredIceId={null}
      targetingMode={false}
      validTargets={[]}
      onNodeClick={() => {}}
      onNodeHover={() => {}}
      onIceClick={() => {}}
      onIceHover={() => {}}
    />
  );
}
