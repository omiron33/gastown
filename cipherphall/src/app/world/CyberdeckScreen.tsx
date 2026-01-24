import React, { useEffect } from "react";
import { Html } from "@react-three/drei";
import CyberdeckRig from "./CyberdeckRig";
import TerminalShell from "./TerminalShell";
import { useTerminalSession } from "./useTerminalSession";
import { TerminalAppId } from "./poi";
import {
  CyberdeckRenderer,
  useDeckProgressionStore,
  CyberdeckClass,
} from "../deck/cyberdecks";

type CyberdeckScreenProps = {
  terminalApp: TerminalAppId;
  onClose: () => void;
  visible?: boolean;
};

const SCREEN_RESOLUTION = { width: 1024, height: 512 };
const SCREEN_SIZE = { width: 2.06, height: 0.96 };

const CyberdeckScreen = ({
  terminalApp,
  onClose,
  visible = true,
}: CyberdeckScreenProps) => {
  const session = useTerminalSession({ terminalApp, onClose });

  // Admin mode: auto-select Decker class if no class selected
  const selectedClass = useDeckProgressionStore((state) => state.selectedClass);
  const selectClass = useDeckProgressionStore((state) => state.selectClass);
  const jackIn = useDeckProgressionStore((state) => state.jackIn);
  const jackStatus = useDeckProgressionStore((state) => state.jackStatus);

  useEffect(() => {
    // Auto-initialize with Decker class for dev/admin mode
    if (selectedClass === null) {
      selectClass(CyberdeckClass.Decker);
    }
  }, [selectedClass, selectClass]);

  useEffect(() => {
    // Auto jack-in when terminal opens
    if (jackStatus === "offline" && selectedClass !== null) {
      jackIn();
    }
  }, [jackStatus, jackIn, selectedClass]);

  const scaleX = SCREEN_SIZE.width / SCREEN_RESOLUTION.width;
  const scaleY = SCREEN_SIZE.height / SCREEN_RESOLUTION.height;

  return (
    <CyberdeckRig visible={visible}>
      <group scale={[scaleX, scaleY, 1]}>
        <Html
          transform
          occlude={false}
          distanceFactor={1}
          className="terminal-surface"
          style={{
            width: `${SCREEN_RESOLUTION.width}px`,
            height: `${SCREEN_RESOLUTION.height}px`,
          }}
        >
          <CyberdeckRenderer className="cyberdeck-screen-view">
            <TerminalShell
              terminalApp={terminalApp}
              meta={session.meta}
              lines={session.lines}
              commandInput={session.commandInput}
              onCommandChange={session.setCommandInput}
              onRun={session.handleRun}
              inputRef={session.inputRef}
              variant="surface"
              showContext={false}
              statusHint="ESC or type `exit` to jack out."
            />
          </CyberdeckRenderer>
        </Html>
      </group>
    </CyberdeckRig>
  );
};

export default CyberdeckScreen;
