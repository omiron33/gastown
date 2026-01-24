import React from "react";
import { Html } from "@react-three/drei";
import TerminalShell from "./TerminalShell";
import { useTerminalSession } from "./useTerminalSession";
import { TerminalAppId } from "./poi";

const SCREEN_RESOLUTION = { width: 1024, height: 512 };
const SCREEN_SIZE = { width: 2.06, height: 0.96 };

const TerminalSurface = ({
  terminalApp,
  onClose,
}: {
  terminalApp: TerminalAppId;
  onClose: () => void;
}) => {
  const session = useTerminalSession({ terminalApp, onClose });

  const scaleX = SCREEN_SIZE.width / SCREEN_RESOLUTION.width;
  const scaleY = SCREEN_SIZE.height / SCREEN_RESOLUTION.height;

  return (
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
      </Html>
    </group>
  );
};

export default TerminalSurface;
