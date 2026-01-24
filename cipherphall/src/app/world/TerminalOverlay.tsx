import TerminalShell from "./TerminalShell";
import { useTerminalSession } from "./useTerminalSession";
import { TerminalAppId } from "./poi";

type TerminalOverlayProps = {
  terminalApp: TerminalAppId;
  onClose: () => void;
};

const TerminalOverlay = ({ terminalApp, onClose }: TerminalOverlayProps) => {
  const session = useTerminalSession({ terminalApp, onClose });

  return (
    <div className="terminal-overlay" role="dialog" aria-modal="true">
      <div className="terminal-overlay__scrim" />
      <div className="terminal-overlay__panel">
        <TerminalShell
          terminalApp={terminalApp}
          meta={session.meta}
          lines={session.lines}
          commandInput={session.commandInput}
          onCommandChange={session.setCommandInput}
          onRun={session.handleRun}
          inputRef={session.inputRef}
          variant="overlay"
          showContext={true}
        />
      </div>
    </div>
  );
};

export default TerminalOverlay;
