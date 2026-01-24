import { useEffect, useState } from "react";
import { AssetManifest } from "./manifest";
import { groupAssetsByCategory, loadAssetManifest } from "./assetLoader";

type AssetTestSceneProps = {
  title?: string;
};

const AssetTestScene = ({ title = "Asset Test" }: AssetTestSceneProps) => {
  const [manifest, setManifest] = useState<AssetManifest | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    loadAssetManifest()
      .then((data) => {
        if (mounted) {
          setManifest(data);
        }
      })
      .catch((err: unknown) => {
        if (mounted) {
          setError(err instanceof Error ? err.message : String(err));
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const assets = manifest?.assets ?? [];
  const grouped = groupAssetsByCategory(assets);

  return (
    <div className="asset-test">
      <h3>{title}</h3>
      {error ? <p className="asset-test__error">{error}</p> : null}
      <div className="asset-test__grid">
        {Object.entries(grouped).map(([category, entries]) => (
          <div key={category} className="asset-test__card">
            <span className="asset-test__label">{category}</span>
            <strong>{entries.length}</strong>
          </div>
        ))}
        {assets.length === 0 ? (
          <div className="asset-test__card">
            <span className="asset-test__label">assets</span>
            <strong>0</strong>
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default AssetTestScene;
