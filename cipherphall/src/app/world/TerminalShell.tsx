import React, { RefObject } from "react";
import { TerminalLine } from "../gameplay/terminal";
import { TerminalAppId } from "./poi";
import { TerminalMeta } from "./useTerminalSession";

export type TerminalShellVariant = "overlay" | "surface";

export type TerminalShellProps = {
  terminalApp: TerminalAppId;
  meta: TerminalMeta;
  lines: TerminalLine[];
  commandInput: string;
  onCommandChange: (value: string) => void;
  onRun: () => void;
  inputRef?: RefObject<HTMLInputElement>;
  variant?: TerminalShellVariant;
  showContext?: boolean;
  statusHint?: string;
};

const TerminalShell = ({
  terminalApp,
  meta,
  lines,
  commandInput,
  onCommandChange,
  onRun,
  inputRef,
  variant = "overlay",
  showContext = true,
  statusHint = "Press ESC or type `exit` to return to the yard.",
}: TerminalShellProps) => {
  return (
    <div className={`terminal-shell terminal-shell--${variant}`}>
      <header className="terminal-shell__header">
        <div>
          <p className="terminal-shell__kicker">Target System</p>
          <h2>{meta.title}</h2>
        </div>
        <div className="terminal-shell__meta">
          <div>
            <span className="terminal-shell__label">Session</span>
            <span className="terminal-shell__value">{meta.target}</span>
          </div>
          <div>
            <span className="terminal-shell__label">Mode</span>
            <span className="terminal-shell__value">Terminal</span>
          </div>
        </div>
      </header>

      <div className="terminal-shell__grid">
        <div className="terminal-shell__console">
          <div className="terminal-shell__console-lines">
            {lines.map((line, index) => (
              <div
                key={`${line.type}-${index}`}
                className={`terminal-line terminal-line--${line.type}`}
              >
                {line.text}
              </div>
            ))}
          </div>
        </div>
        {showContext ? (
          <aside className="terminal-shell__context">
            <h3>Context</h3>
            <div className="terminal-shell__context-list">
              <div className="terminal-shell__context-row">
                <span>Terminal App</span>
                <strong>{terminalApp}</strong>
              </div>
              <div className="terminal-shell__context-row">
                <span>Hint</span>
                <strong>Type `help` or `exit`</strong>
              </div>
            </div>
          </aside>
        ) : null}
      </div>

      <div className="terminal-shell__footer">
        <div className="terminal-shell__input">
          <span className="terminal-shell__prompt">$</span>
          <input
            ref={inputRef}
            className="terminal-shell__input-field"
            value={commandInput}
            onChange={(event) => onCommandChange(event.target.value)}
            placeholder="Enter command..."
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                onRun();
              }
            }}
          />
          <button type="button" onClick={onRun}>
            Run
          </button>
        </div>
        <div className="terminal-shell__status">{statusHint}</div>
      </div>
    </div>
  );
};

export default TerminalShell;
