import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF, Environment } from "@react-three/drei";
import { Suspense, useEffect, useRef, Component, type ReactNode, memo } from "react";
import { Box3, Vector3, Group } from "three";

// Error boundary to catch GLB loading errors
class GLBErrorBoundary extends Component<
  { children: ReactNode; fallback?: ReactNode },
  { hasError: boolean; error?: Error }
> {
  constructor(props: { children: ReactNode; fallback?: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("[GLBViewer] Error loading model:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }
    return this.props.children;
  }
}

type GLBModelProps = {
  url: string;
};

const GLBModel = ({ url }: GLBModelProps) => {
  const { scene } = useGLTF(url, true); // true = use draco decoder if needed
  const { camera } = useThree();
  const groupRef = useRef<Group>(null);

  useEffect(() => {
    console.log("[GLBViewer] Loading model:", url);
  }, [url]);

  useEffect(() => {
    if (groupRef.current && scene) {
      // Calculate bounding box of the loaded model
      const box = new Box3().setFromObject(groupRef.current);
      const size = box.getSize(new Vector3());
      const center = box.getCenter(new Vector3());

      // Center the model at origin
      groupRef.current.position.sub(center);

      // Calculate camera distance to fit model in view
      const maxDim = Math.max(size.x, size.y, size.z);
      const fov = 40 * (Math.PI / 180); // Convert to radians
      const cameraDistance = (maxDim / 2) / Math.tan(fov / 2) * 1.5; // 1.5x padding

      // Position camera to look at model
      camera.position.set(cameraDistance * 0.7, cameraDistance * 0.5, cameraDistance * 0.7);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    }
  }, [scene, camera]);

  return (
    <group ref={groupRef}>
      <primitive object={scene.clone()} />
    </group>
  );
};

const LoadingFallback = () => (
  <mesh>
    <boxGeometry args={[0.5, 0.5, 0.5]} />
    <meshStandardMaterial color="#666" wireframe />
  </mesh>
);

// Error fallback shown when model fails to load
const ErrorFallback = ({ src }: { src: string }) => (
  <div style={{
    width: "100%",
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "rgba(255,0,0,0.1)",
    color: "#f66",
    fontSize: "10px",
    padding: "4px",
    textAlign: "center"
  }}>
    ⚠️ Load failed
  </div>
);

type GLBViewerProps = {
  src: string;
  className?: string;
  style?: React.CSSProperties;
};

const GLBViewer = ({ src, className, style }: GLBViewerProps) => {
  return (
    <div className={className} style={{ width: "100%", height: "100%", ...style }}>
      <GLBErrorBoundary fallback={<ErrorFallback src={src} />}>
        <Canvas camera={{ position: [2, 1.5, 2], fov: 40 }}>
          <ambientLight intensity={0.6} />
          <directionalLight position={[5, 5, 5]} intensity={1.2} />
          <directionalLight position={[-3, 2, -3]} intensity={0.4} />
          <Suspense fallback={<LoadingFallback />}>
            <GLBModel url={src} />
            <Environment preset="studio" />
          </Suspense>
          <OrbitControls
            target={[0, 0, 0]}
            enablePan={false}
            minDistance={0.5}
            maxDistance={20}
            autoRotate
            autoRotateSpeed={1.5}
          />
        </Canvas>
      </GLBErrorBoundary>
    </div>
  );
};

const MemoizedGLBViewer = memo(GLBViewer);

// Expose cache clear for debugging
// Note: useGLTF.clear() requires paths to clear, so we use a wildcard pattern
export const clearGLTFCache = (paths: string[] = []) => {
  if (paths.length > 0) {
    useGLTF.clear(paths);
  }
  console.log("[GLBViewer] Cache cleared for paths:", paths.length > 0 ? paths : "none specified");
};

// Make it available on window for debugging
if (typeof window !== "undefined") {
  (window as unknown as { clearGLTFCache: typeof clearGLTFCache }).clearGLTFCache = clearGLTFCache;
}

export default MemoizedGLBViewer;
