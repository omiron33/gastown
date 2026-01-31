export type TerminalAppId =
  | "mission_board"
  | "clinic"
  | "vendor"
  | "loadout"
  | "agent_ops"
  | "city_scan"
  | "ar_settings";

export type SceneId =
  | "hub"
  | "clinic_interior"
  | "ops_interior"
  | "vendor_interior"
  | "district_exterior"
  | "district_gate"
  | "yard_outskirts"
  | "relay_spire"
  | "relay_site"
  | "shard_caches"
  | "courier_cache"
  | "safehouse_interior"
  | "corridor"
  | "ether_seam"
  | "ether_vault"
  | "ether_icewall"
  | "ether_backdoor"
  | "corp_telemetry"
  | "exfil_zone";

export type InteractableKind = "terminal" | "gate" | "loot" | "npc" | "portal";

export type InteractableDefinition = {
  id: string;
  kind: InteractableKind;
  label: string;
  position: [number, number, number];
  approachRadius: number;
  assetId?: string;
  terminalApp?: TerminalAppId;
  gateTarget?: "hub" | "district";
  spawnPoint?: [number, number, number];
  requiresStreetdeck?: boolean;
  requiredDeckTier?: number;
  portalTarget?: SceneId;
  portalSpawn?: [number, number, number];
  scene?: SceneId;
};

// City grid spawn - matching HUB_PLAYER_SPAWN hex { q: -4, r: -3 }
// Calculated via hexToWorld with HEX_SIZE=1.0
export const HUB_SPAWN: [number, number, number] = [-9.526279441628825, 0.5, -4.5];
export const DISTRICT_SPAWN: [number, number, number] = [0, 0.5, 15];

export const HUB_POIS: InteractableDefinition[] = [
  // Terminals - positions from Blender (X stays same, Y->Z, Blender Z ignored for ground level)
  {
    id: "poi_mission_board",
    kind: "terminal",
    label: "Mission Board",
    position: [0, 0, -12],  // Blender: (0, -12, 0.1)
    approachRadius: 1.5,
    assetId: "term_mission",
    terminalApp: "mission_board",
    scene: "hub",
  },
  {
    id: "poi_loadout",
    kind: "terminal",
    label: "Loadout Dock",
    position: [4, 0, -12],  // Blender: (4, -12, 0.1)
    approachRadius: 1.5,
    assetId: "term_loadout",
    terminalApp: "loadout",
    scene: "hub",
  },
  {
    id: "poi_clinic_terminal_hub",
    kind: "terminal",
    label: "Clinic Check-In",
    position: [-11.5, 0, 0],  // Blender: (-11.5, 0, 0.1)
    approachRadius: 1.5,
    assetId: "term_clinic",
    terminalApp: "clinic",
    scene: "hub",
  },
  {
    id: "poi_vendor_terminal_hub",
    kind: "terminal",
    label: "Vendor Kiosk",
    position: [11.5, 0, 0],  // Blender: (11.5, 0, 0.1)
    approachRadius: 1.5,
    assetId: "term_vendor",
    terminalApp: "vendor",
    scene: "hub",
  },
  {
    id: "poi_ops_terminal_hub",
    kind: "terminal",
    label: "Agent Ops Terminal",
    position: [0, 0, 12],  // Blender: (0, 12, 0.1)
    approachRadius: 1.5,
    assetId: "term_agent_ops",
    terminalApp: "agent_ops",
    requiresStreetdeck: true,
    scene: "hub",
  },
];

export const HUB_NPCS: InteractableDefinition[] = [
  // NPCs - positions from Blender (X stays same, Y->Z)
  {
    id: "npc_rook_vance",
    kind: "npc",
    label: "Rook Vance",
    position: [-2.5, 0, -11.0],  // Blender: (-2.5, -11.0, 0.0)
    approachRadius: 1.2,
    assetId: "npc_rook",
    terminalApp: "mission_board",
    scene: "hub",
  },
  {
    id: "npc_yard_runner",
    kind: "npc",
    label: "Yard Runner",
    position: [3.5, 0, -10.5],  // Blender: (3.5, -10.5, 0.0)
    approachRadius: 1.2,
    assetId: "npc_runner",
    scene: "hub",
  },
  {
    id: "npc_lira",
    kind: "npc",
    label: "Lira",
    position: [0, 0, 6.5],  // Behind clinic counter
    approachRadius: 1.2,
    assetId: "npc_lira",
    scene: "clinic_interior",
  },
  {
    id: "npc_null_avatar",
    kind: "npc",
    label: "Null Avatar",
    position: [1.8, 0, 10.8],  // Blender: (1.8, 10.8, 0.0)
    approachRadius: 1.2,
    assetId: "npc_nullavatar",
    scene: "hub",
  },
];

export const HUB_GATES: InteractableDefinition[] = [
  // Gates at edges of hub floor
  {
    id: "gate_repo",
    kind: "gate",
    label: "Repo District Gate",
    position: [16, 0, 0],
    approachRadius: 1.5,
    assetId: "gate_repo",
    gateTarget: "district",
    spawnPoint: DISTRICT_SPAWN,
    scene: "hub",
  },
  {
    id: "gate_hub",
    kind: "gate",
    label: "Return Gate",
    position: [-16, 0, 0],
    approachRadius: 1.5,
    assetId: "gate_hub",
    gateTarget: "hub",
    spawnPoint: HUB_SPAWN,
    scene: "hub",
  },
];

export const HUB_PORTALS: InteractableDefinition[] = [
  // Portals near building entrances
  {
    id: "portal_clinic",
    kind: "portal",
    label: "Enter Clinic",
    position: [-8.0, 0, 0],  // Clinic door (west)
    approachRadius: 1.5,
    portalTarget: "clinic_interior",
    portalSpawn: [0, 0.6, -6.9],
    scene: "hub",
  },
  {
    id: "portal_vendor",
    kind: "portal",
    label: "Enter Vendor",
    position: [8.0, 0, 0],  // Vendor door (east)
    approachRadius: 1.5,
    portalTarget: "vendor_interior",
    portalSpawn: [0, 0.6, -6.9],
    scene: "hub",
  },
  {
    id: "portal_ops",
    kind: "portal",
    label: "Enter Ops",
    position: [0, 0, 5.8],  // Ops door (north)
    approachRadius: 1.5,
    portalTarget: "ops_interior",
    portalSpawn: [0, 0.6, -8.9],
    scene: "hub",
  },
];

export const HUB_SCENE_PORTALS: InteractableDefinition[] = [
  // Scene travel portals along hub perimeter
  {
    id: "portal_district",
    kind: "portal",
    label: "District",
    position: [-12, 0, -14],
    approachRadius: 1.2,
    portalTarget: "district_exterior",
    portalSpawn: [0, 0.6, -14.2],
    scene: "hub",
  },
  {
    id: "portal_yard",
    kind: "portal",
    label: "Yard Outskirts",
    position: [-6, 0, -14],
    approachRadius: 1.2,
    portalTarget: "yard_outskirts",
    portalSpawn: [0, 0.6, -8.2],
    scene: "hub",
  },
  {
    id: "portal_shards",
    kind: "portal",
    label: "Shard Caches",
    position: [0, 0, -14],
    approachRadius: 1.2,
    portalTarget: "shard_caches",
    portalSpawn: [0, 0.6, -6.2],
    scene: "hub",
  },
  {
    id: "portal_courier",
    kind: "portal",
    label: "Courier Cache",
    position: [6, 0, -14],
    approachRadius: 1.2,
    portalTarget: "courier_cache",
    portalSpawn: [0, 0.6, -4.2],
    scene: "hub",
  },
  {
    id: "portal_exfil",
    kind: "portal",
    label: "Exfil Zone",
    position: [12, 0, -14],
    approachRadius: 1.2,
    portalTarget: "exfil_zone",
    portalSpawn: [0, 0.6, -5.2],
    scene: "hub",
  },
  {
    id: "portal_ether_seam",
    kind: "portal",
    label: "Ether Seam",
    position: [-12, 0, 14],
    approachRadius: 1.2,
    portalTarget: "ether_seam",
    portalSpawn: [0, 0.6, -6.2],
    scene: "hub",
  },
  {
    id: "portal_ether_vault",
    kind: "portal",
    label: "Ether Vault",
    position: [-6, 0, 14],
    approachRadius: 1.2,
    portalTarget: "ether_vault",
    portalSpawn: [0, 0.6, -5.2],
    scene: "hub",
  },
  {
    id: "portal_ether_icewall",
    kind: "portal",
    label: "Ether Icewall",
    position: [0, 0, 14],
    approachRadius: 1.2,
    portalTarget: "ether_icewall",
    portalSpawn: [0, 0.6, -4.2],
    scene: "hub",
  },
  {
    id: "portal_ether_backdoor",
    kind: "portal",
    label: "Ether Backdoor",
    position: [6, 0, 14],
    approachRadius: 1.2,
    portalTarget: "ether_backdoor",
    portalSpawn: [0, 0.6, -4.2],
    scene: "hub",
  },
  {
    id: "portal_corp_telemetry",
    kind: "portal",
    label: "Corp Telemetry",
    position: [12, 0, 14],
    approachRadius: 1.2,
    portalTarget: "corp_telemetry",
    portalSpawn: [0, 0.6, -4.2],
    scene: "hub",
  },
  {
    id: "portal_district_gate",
    kind: "portal",
    label: "District Gate",
    position: [-14, 0, -8],
    approachRadius: 1.2,
    portalTarget: "district_gate",
    portalSpawn: [0, 0.6, -4.2],
    scene: "hub",
  },
  {
    id: "portal_relay_spire",
    kind: "portal",
    label: "Relay Spire",
    position: [-14, 0, 0],
    approachRadius: 1.2,
    portalTarget: "relay_spire",
    portalSpawn: [0, 0.6, -9.2],
    scene: "hub",
  },
  {
    id: "portal_relay_site",
    kind: "portal",
    label: "Relay Site",
    position: [-14, 0, 8],
    approachRadius: 1.2,
    portalTarget: "relay_site",
    portalSpawn: [0, 0.6, -3.2],
    scene: "hub",
  },
  {
    id: "portal_safehouse",
    kind: "portal",
    label: "Safehouse",
    position: [14, 0, -8],
    approachRadius: 1.2,
    portalTarget: "safehouse_interior",
    portalSpawn: [0, 0.6, -3.2],
    scene: "hub",
  },
  {
    id: "portal_corridor",
    kind: "portal",
    label: "Corridor",
    position: [14, 0, 8],
    approachRadius: 1.2,
    portalTarget: "corridor",
    portalSpawn: [0, 0.6, -5.2],
    scene: "hub",
  },
];

export const INTERIOR_POIS: Record<SceneId, InteractableDefinition[]> = {
  hub: [],
  clinic_interior: [
    {
      id: "poi_clinic_terminal",
      kind: "terminal",
      label: "Clinic Terminal",
      position: [0, 0, 6.0],
      approachRadius: 0.9,
      assetId: "term_clinic",
      terminalApp: "clinic",
      scene: "clinic_interior",
    },
  ],
  vendor_interior: [
    {
      id: "poi_vendor_terminal",
      kind: "terminal",
      label: "Vendor Stall",
      position: [0, 0, 5.6],
      approachRadius: 0.9,
      assetId: "term_vendor",
      terminalApp: "vendor",
      scene: "vendor_interior",
    },
  ],
  ops_interior: [
    {
      id: "poi_ops_terminal",
      kind: "terminal",
      label: "Agent Ops",
      position: [0, 0, 8.0],
      approachRadius: 0.9,
      assetId: "term_agent_ops",
      terminalApp: "agent_ops",
      requiresStreetdeck: true,
      scene: "ops_interior",
    },
  ],
  district_exterior: [],
  district_gate: [],
  yard_outskirts: [],
  relay_spire: [],
  relay_site: [],
  shard_caches: [],
  courier_cache: [],
  safehouse_interior: [],
  corridor: [],
  ether_seam: [],
  ether_vault: [],
  ether_icewall: [],
  ether_backdoor: [],
  corp_telemetry: [],
  exfil_zone: [],
};

export const INTERIOR_PORTALS: Record<SceneId, InteractableDefinition[]> = {
  hub: [],
  clinic_interior: [
    {
      id: "portal_exit_clinic",
      kind: "portal",
      label: "Exit to Yard",
      position: [0, 0, -7.8],
      approachRadius: 1.0,
      portalTarget: "hub",
      scene: "clinic_interior",
    },
  ],
  vendor_interior: [
    {
      id: "portal_exit_vendor",
      kind: "portal",
      label: "Exit to Yard",
      position: [0, 0, -7.8],
      approachRadius: 1.0,
      portalTarget: "hub",
      scene: "vendor_interior",
    },
  ],
  ops_interior: [
    {
      id: "portal_exit_ops",
      kind: "portal",
      label: "Exit to Yard",
      position: [0, 0, -9.8],
      approachRadius: 1.0,
      portalTarget: "hub",
      scene: "ops_interior",
    },
  ],
  district_exterior: [
    {
      id: "portal_exit_district",
      kind: "portal",
      label: "Return to Hub",
      position: [0, 0, -14.6],
      approachRadius: 1.0,
      portalTarget: "hub",
      scene: "district_exterior",
    },
  ],
  district_gate: [
    {
      id: "portal_exit_district_gate",
      kind: "portal",
      label: "Return to Hub",
      position: [0, 0, -4.6],
      approachRadius: 1.0,
      portalTarget: "hub",
      scene: "district_gate",
    },
  ],
  yard_outskirts: [
    {
      id: "portal_exit_yard",
      kind: "portal",
      label: "Return to Hub",
      position: [0, 0, -8.6],
      approachRadius: 1.0,
      portalTarget: "hub",
      scene: "yard_outskirts",
    },
  ],
  relay_spire: [
    {
      id: "portal_exit_relay_spire",
      kind: "portal",
      label: "Return to Hub",
      position: [0, 0, -9.6],
      approachRadius: 1.0,
      portalTarget: "hub",
      scene: "relay_spire",
    },
  ],
  relay_site: [
    {
      id: "portal_exit_relay_site",
      kind: "portal",
      label: "Return to Hub",
      position: [0, 0, -3.6],
      approachRadius: 1.0,
      portalTarget: "hub",
      scene: "relay_site",
    },
  ],
  shard_caches: [
    {
      id: "portal_exit_shard_caches",
      kind: "portal",
      label: "Return to Hub",
      position: [0, 0, -6.6],
      approachRadius: 1.0,
      portalTarget: "hub",
      scene: "shard_caches",
    },
  ],
  courier_cache: [
    {
      id: "portal_exit_courier_cache",
      kind: "portal",
      label: "Return to Hub",
      position: [0, 0, -4.6],
      approachRadius: 1.0,
      portalTarget: "hub",
      scene: "courier_cache",
    },
  ],
  safehouse_interior: [
    {
      id: "portal_exit_safehouse",
      kind: "portal",
      label: "Return to Hub",
      position: [0, 0, -3.6],
      approachRadius: 1.0,
      portalTarget: "hub",
      scene: "safehouse_interior",
    },
  ],
  corridor: [
    {
      id: "portal_exit_corridor",
      kind: "portal",
      label: "Return to Hub",
      position: [0, 0, -5.6],
      approachRadius: 1.0,
      portalTarget: "hub",
      scene: "corridor",
    },
  ],
  ether_seam: [
    {
      id: "portal_exit_ether_seam",
      kind: "portal",
      label: "Return to Hub",
      position: [0, 0, -6.6],
      approachRadius: 1.0,
      portalTarget: "hub",
      scene: "ether_seam",
    },
  ],
  ether_vault: [
    {
      id: "portal_exit_ether_vault",
      kind: "portal",
      label: "Return to Hub",
      position: [0, 0, -5.6],
      approachRadius: 1.0,
      portalTarget: "hub",
      scene: "ether_vault",
    },
  ],
  ether_icewall: [
    {
      id: "portal_exit_ether_icewall",
      kind: "portal",
      label: "Return to Hub",
      position: [0, 0, -4.6],
      approachRadius: 1.0,
      portalTarget: "hub",
      scene: "ether_icewall",
    },
  ],
  ether_backdoor: [
    {
      id: "portal_exit_ether_backdoor",
      kind: "portal",
      label: "Return to Hub",
      position: [0, 0, -4.6],
      approachRadius: 1.0,
      portalTarget: "hub",
      scene: "ether_backdoor",
    },
  ],
  corp_telemetry: [
    {
      id: "portal_exit_corp_telemetry",
      kind: "portal",
      label: "Return to Hub",
      position: [0, 0, -4.6],
      approachRadius: 1.0,
      portalTarget: "hub",
      scene: "corp_telemetry",
    },
  ],
  exfil_zone: [
    {
      id: "portal_exit_exfil",
      kind: "portal",
      label: "Return to Hub",
      position: [0, 0, -5.6],
      approachRadius: 1.0,
      portalTarget: "hub",
      scene: "exfil_zone",
    },
  ],
};
