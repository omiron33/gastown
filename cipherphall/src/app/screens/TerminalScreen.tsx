import { useState } from "react";
const terminalSession = {
  title: "Streetdeck Terminal",
  target: "Latchpoint Relay",
  trace: { current: 18, max: 40, delta: "+2" },
  status: "Executing",
};

const consoleLines = [
  { type: "system", text: "Boot sequence engaged :: session key rotated." },
  { type: "prompt", text: "$ trace --node dock-7-relay" },
  { type: "response", text: "handshake queued :: latency 220ms" },
  { type: "prompt", text: "$ siphon --quiet" },
  { type: "response", text: "awaiting clearance :: access window 00:42" },
  { type: "system", text: "watcher sweep detected :: scrub signatures" },
  { type: "prompt", text: "$ scrub --depth 2" },
  { type: "response", text: "signatures masked :: trace +2" },
];

const historyEntries = [
  {
    time: "2m ago",
    command: "trace --node dock-7-relay",
    state: "success",
    summary: "Handshake queued; relay latency stable.",
    traceDelta: "+1",
    source: "player",
  },
  {
    time: "5m ago",
    command: "probe --grid alpha",
    state: "blocked",
    summary: "Access lockout from patrol sweep.",
    traceDelta: "+3",
    source: "system",
  },
  {
    time: "9m ago",
    command: "siphon --quiet",
    state: "cooldown",
    summary: "Cooldown 00:42 remaining.",
    traceDelta: "0",
    source: "player",
  },
];

const contextRows = [
  { label: "Active Node", value: "Dock-7 Relay :: Tier 2" },
  { label: "Quest Hint", value: "Match signal bursts to unlock payload." },
  { label: "Access Keys", value: "VX-45 :: 1 use remaining" },
  { label: "Inventory", value: "Signal Lure, Quiet Tap, Ghost Chip" },
];

const TerminalScreen = () => {
  const [commandInput, setCommandInput] = useState("trace --node dock-7-relay");
  const [lines, setLines] = useState(consoleLines);
  const [trace] = useState(terminalSession.trace);

  const handleRun = () => {
    setLines((prev) => [
      ...prev,
      { type: "prompt", text: `$ ${commandInput}` },
      { type: "response", text: "Use the in-world terminals to run commands." },
    ]);
    setCommandInput("");
  };

  return (
    <section className="screen screen--terminal">
      <div className="screen__hero">
        <h1>{terminalSession.title}</h1>
        <p>Diegetic console for login, packet tracing, and reward extraction.</p>
      </div>
      <div className="terminal-shell">
        <header className="terminal-shell__header">
          <div>
            <p className="terminal-shell__kicker">Target System</p>
            <h2>{terminalSession.target}</h2>
          </div>
          <div className="terminal-shell__meta">
            <div>
              <span className="terminal-shell__label">Trace</span>
              <span className="terminal-shell__value">
                {trace.current}/{trace.max}
              </span>
              <span className="terminal-shell__badge">{trace.delta}</span>
            </div>
            <div>
              <span className="terminal-shell__label">Status</span>
              <span className="terminal-shell__value">{terminalSession.status}</span>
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
          <aside className="terminal-shell__context">
            <h3>Context Pane</h3>
            <div className="terminal-shell__context-list">
              {contextRows.map((row) => (
                <div key={row.label} className="terminal-shell__context-row">
                  <span>{row.label}</span>
                  <strong>{row.value}</strong>
                </div>
              ))}
            </div>
          </aside>
        </div>
        <div className="terminal-shell__footer">
          <div className="terminal-shell__input">
            <span className="terminal-shell__prompt">$</span>
            <input
              className="terminal-shell__input-field"
              value={commandInput}
              onChange={(event) => setCommandInput(event.target.value)}
              placeholder="Enter command or select a history item…"
            />
            <button type="button" onClick={handleRun}>
              Run
            </button>
          </div>
          <div className="terminal-shell__history">
            <h3>History Shelf</h3>
            <div className="terminal-shell__history-list">
              {historyEntries.map((entry) => (
                <div key={entry.command} className="terminal-shell__history-item">
                  <div>
                    <span className="terminal-shell__history-time">{entry.time}</span>
                    <span className={`terminal-shell__history-state state--${entry.state}`}>
                      {entry.state}
                    </span>
                    <span className="terminal-shell__history-source">{entry.source}</span>
                  </div>
                  <strong>{entry.command}</strong>
                  <p>{entry.summary}</p>
                  <span className="terminal-shell__history-trace">
                    Trace {entry.traceDelta}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TerminalScreen;
