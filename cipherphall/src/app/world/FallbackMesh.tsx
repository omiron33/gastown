import { MeshProps } from "@react-three/fiber";
import { forwardRef, type Ref } from "react";
import { Mesh, Object3D } from "three";

export type FallbackKind =
  | "player"
  | "terminal"
  | "gate"
  | "portal"
  | "loot"
  | "npc"
  | "prop"
  | "building"
  | "marker";

type FallbackMeshProps = MeshProps & {
  kind: FallbackKind;
  color?: string;
  scale?: number;
};

const geometryForKind = (kind: FallbackKind, scale: number) => {
  switch (kind) {
    case "player":
      return <cylinderGeometry args={[0.35 * scale, 0.4 * scale, 1.2 * scale, 12]} />;
    case "terminal":
      return <boxGeometry args={[1.1 * scale, 1.4 * scale, 0.8 * scale]} />;
    case "gate":
      return <torusGeometry args={[0.9 * scale, 0.2 * scale, 8, 24]} />;
    case "portal":
      return <boxGeometry args={[1.4 * scale, 2.4 * scale, 0.35 * scale]} />;
    case "loot":
      return <boxGeometry args={[0.6 * scale, 0.6 * scale, 0.6 * scale]} />;
    case "npc":
      return <cylinderGeometry args={[0.3 * scale, 0.35 * scale, 1.1 * scale, 10]} />;
    case "marker":
      return <coneGeometry args={[0.45 * scale, 0.7 * scale, 8]} />;
    default:
      return <boxGeometry args={[1.2 * scale, 1.2 * scale, 1.2 * scale]} />;
  }
};

const FallbackMesh = forwardRef<Object3D, FallbackMeshProps>(
  ({ kind, color = "#5c646f", scale = 1, ...props }, ref) => {
    return (
      <mesh ref={ref as Ref<Mesh>} {...props}>
        {geometryForKind(kind, scale)}
        <meshStandardMaterial color={color} />
      </mesh>
    );
  }
);

FallbackMesh.displayName = "FallbackMesh";

export default FallbackMesh;
