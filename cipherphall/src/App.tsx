import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./app/AppShell";
import AppErrorBoundary from "./app/errors/AppErrorBoundary";
import { AppStateProvider } from "./app/state/store";
import { TauriEventProvider } from "./app/providers/TauriEventProvider";
import { AtmosphereProvider } from "./app/atmosphere";
import { DialogProvider } from "./app/dialog";
import WorldScreen from "./app/screens/WorldScreen";
import AdminAssetPipelineScreen from "./app/screens/AdminAssetPipelineScreen";
import AssetImageGenScreen from "./app/screens/AssetImageGenScreen";
import AdminQuestManagerScreen from "./app/screens/AdminQuestManagerScreen";
import AdminGearScreen from "./app/screens/AdminGearScreen";
import AdminAtmosphereScreen from "./app/screens/AdminAtmosphereScreen";
import AdminDialogScreen from "./app/screens/AdminDialogScreen";
import AdminOpsScreen from "./app/screens/AdminOpsScreen";
import DeckScreen from "./app/screens/DeckScreen";
import ImageCompareScreen from "./app/screens/ImageCompareScreen";
import AdminLayout from "./app/screens/AdminLayout";

const App = () => {
  return (
    <AppErrorBoundary>
      <AppStateProvider>
        <TauriEventProvider>
          <AtmosphereProvider>
            <DialogProvider>
              <AppShell>
              <Routes>
                <Route path="/" element={<Navigate to="/admin/asset-pipeline" replace />} />
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Navigate to="/admin/asset-pipeline" replace />} />
                  <Route path="asset-pipeline" element={<AdminAssetPipelineScreen />} />
                  <Route path="asset-image-gen" element={<AssetImageGenScreen />} />
                  <Route path="quest-manager" element={<AdminQuestManagerScreen />} />
                  <Route path="gear" element={<AdminGearScreen />} />
                  <Route path="atmosphere" element={<AdminAtmosphereScreen />} />
                  <Route path="dialog" element={<AdminDialogScreen />} />
                  <Route path="ops" element={<AdminOpsScreen />} />
                  <Route path="deck" element={<DeckScreen />} />
                  <Route path="image-compare" element={<ImageCompareScreen />} />
                  <Route path="world" element={<WorldScreen />} />
                </Route>
                <Route path="/world" element={<Navigate to="/admin/world" replace />} />
                <Route path="*" element={<Navigate to="/admin/asset-pipeline" replace />} />
              </Routes>
              </AppShell>
            </DialogProvider>
          </AtmosphereProvider>
        </TauriEventProvider>
      </AppStateProvider>
    </AppErrorBoundary>
  );
};

export default App;
