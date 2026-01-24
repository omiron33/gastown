import { useEffect, useMemo, useRef, useState } from "react";
import {
  executeTerminalCommand,
  renderTerminalLines,
  TerminalLine,
} from "../gameplay/terminal";
import { useAppDispatch, useAppState } from "../state/store";
import { defaultProgression } from "../state/defaults";
import { RepoInfo, WorldLayoutResult } from "../tauri/types";
import { TerminalAppId } from "./poi";

export type TerminalMeta = { title: string; target: string };

type TerminalSessionOptions = {
  terminalApp: TerminalAppId;
  onClose: () => void;
};

const appMeta: Record<TerminalAppId, TerminalMeta> = {
  mission_board: { title: "Mission Board", target: "Latchpoint Relay" },
  clinic: { title: "Streetdeck Clinic", target: "Clinic Node" },
  vendor: { title: "Vendor Stall", target: "Trade Exchange" },
  loadout: { title: "Loadout Dock", target: "Deck Bay" },
  agent_ops: { title: "Agent Ops", target: "Ops Relay" },
  city_scan: { title: "City Scan", target: "Repo Scanner" },
  ar_settings: { title: "AR Settings", target: "Streetdeck AR" },
};

const baseLines: TerminalLine[] = [
  { type: "system", text: "Latchpoint terminal online :: secure channel locked" },
];

export const useTerminalSession = ({ terminalApp, onClose }: TerminalSessionOptions) => {
  const appState = useAppState();
  const dispatch = useAppDispatch();
  const progression = appState.progression.stats ?? defaultProgression();
  const activeQuest = appState.quests.active[0] ?? appState.quests.offered[0] ?? null;
  const [commandInput, setCommandInput] = useState("help");
  const [lines, setLines] = useState<TerminalLine[]>(baseLines);
  const [repoRoot, setRepoRoot] = useState(import.meta.env.VITE_REPO_ROOT ?? "");
  const [lastScan, setLastScan] = useState<{
    scanId: string | null;
    repos: RepoInfo[];
    layout: WorldLayoutResult | null;
  }>({
    scanId: null,
    repos: [],
    layout: null,
  });
  const historyRef = useRef<Record<TerminalAppId, TerminalLine[]>>({
    mission_board: baseLines.slice(),
    clinic: baseLines.slice(),
    vendor: baseLines.slice(),
    loadout: baseLines.slice(),
    agent_ops: baseLines.slice(),
    city_scan: baseLines.slice(),
    ar_settings: baseLines.slice(),
  });
  const inputRef = useRef<HTMLInputElement | null>(null);

  const meta = useMemo(() => appMeta[terminalApp], [terminalApp]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [terminalApp]);

  useEffect(() => {
    const history = historyRef.current[terminalApp] ?? baseLines;
    setLines(history);
    setCommandInput("help");
  }, [terminalApp]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const handleRun = async () => {
    const trimmed = commandInput.trim();
    if (!trimmed) {
      return;
    }
    if (trimmed === "exit") {
      onClose();
      return;
    }
    const result = await executeTerminalCommand(trimmed, {
      terminalApp,
      appState,
      progression,
      activeQuest,
      dispatch,
      repoRoot,
      setRepoRoot,
      lastScan,
      setLastScan,
    });
    setLines((prev) => {
      const next = [...prev, ...renderTerminalLines(trimmed, result.lines)];
      const trimmedHistory = next.slice(-120);
      historyRef.current[terminalApp] = trimmedHistory;
      return trimmedHistory;
    });
    setCommandInput("");
  };

  return {
    meta,
    lines,
    commandInput,
    setCommandInput,
    handleRun,
    inputRef,
  };
};
