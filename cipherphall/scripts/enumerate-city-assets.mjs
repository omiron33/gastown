#!/usr/bin/env node
/**
 * Enumerate City Assets
 *
 * Generates a comprehensive asset catalog (90 assets) for the Cipherphall
 * cyberpunk city. Used by the asset pipeline to guide image/mesh generation.
 *
 * Usage: node scripts/enumerate-city-assets.mjs
 * Output: assets/pipeline/asset-catalog.json
 */

import { writeFileSync, readFileSync, existsSync, mkdirSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, "..");
const OUTPUT_PATH = join(PROJECT_ROOT, "assets/pipeline/asset-catalog.json");
const MANIFEST_PATH = join(PROJECT_ROOT, "assets/manifests/assets.json");

// =============================================================================
// Naming Convention
// =============================================================================
// Format: {category}_{subcategory}_{identifier}_{variant}
// Examples:
//   bld_hub_spire_a        (building, hub district, spire, variant a)
//   npc_named_ashline_a    (npc, named character, ashline, variant a)
//   prop_term_mission_a    (prop, terminal, mission board, variant a)
//   ice_sentry_basic_a     (ice, sentry type, basic difficulty, variant a)

// =============================================================================
// Priority Legend
// =============================================================================
// critical - Required for core gameplay loop to function
// high     - Required for full MVP experience
// medium   - Enhances world but not required for MVP
// low      - Nice-to-have ambient/polish

// =============================================================================
// Asset Definitions
// =============================================================================

const BUILDINGS_AND_STRUCTURES = [
  // Hub District - Core Buildings
  {
    id: "bld_hub_spire_a",
    displayName: "Hub Central Spire",
    category: "building",
    subcategory: "landmark",
    district: "hub",
    priority: "critical",
    basePrompt: "A tall, angular cyberpunk spire building. Central hub landmark with communication arrays on top. Multiple levels with external walkways. Neon trim on edges.",
    tags: ["hub", "landmark", "building"],
    linkedPoiIds: [],
    notes: "Existing asset - may need replacement for style consistency",
  },
  {
    id: "bld_hub_clinic_a",
    displayName: "Hub Clinic Building",
    category: "building",
    subcategory: "service",
    district: "hub",
    priority: "critical",
    basePrompt: "A small medical clinic building in cyberpunk style. Clean but worn exterior. Medical cross hologram above entrance. Single story with flat roof.",
    tags: ["hub", "clinic", "building", "interior-portal"],
    linkedPoiIds: ["portal_clinic"],
    notes: "Player enters for trace cleansing",
  },
  {
    id: "bld_hub_vendor_a",
    displayName: "Hub Vendor Shop",
    category: "building",
    subcategory: "service",
    district: "hub",
    priority: "critical",
    basePrompt: "A cyberpunk vendor shop building. Multiple display screens on exterior. Awning or canopy. Merchandise visible through windows.",
    tags: ["hub", "vendor", "building", "interior-portal"],
    linkedPoiIds: ["portal_vendor"],
    notes: "Player enters to buy gear",
  },
  {
    id: "bld_hub_ops_a",
    displayName: "Hub Ops Center",
    category: "building",
    subcategory: "service",
    district: "hub",
    priority: "critical",
    basePrompt: "A high-tech operations center building. Heavy security aesthetic. Antenna arrays on roof. Reinforced door. Agent recruitment center vibe.",
    tags: ["hub", "ops", "building", "interior-portal"],
    linkedPoiIds: ["portal_ops"],
    notes: "Player enters for agent operations",
  },
  {
    id: "bld_hub_gate_arch_a",
    displayName: "District Gate Archway",
    category: "building",
    subcategory: "infrastructure",
    district: "hub",
    priority: "high",
    basePrompt: "A large cyberpunk gate archway for district transitions. Security checkpoint aesthetic. Holographic district name display. Scanner arrays on pillars.",
    tags: ["hub", "gate", "infrastructure"],
    linkedPoiIds: ["gate_repo", "gate_hub"],
    notes: "Used at district boundaries",
  },

  // Industrial District Buildings
  {
    id: "bld_industrial_warehouse_a",
    displayName: "Industrial Warehouse",
    category: "building",
    subcategory: "industrial",
    district: "industrial",
    priority: "high",
    basePrompt: "A large industrial warehouse building. Corrugated metal walls. Loading dock with bay doors. Orange hazard lighting. Smoke stacks on roof.",
    tags: ["industrial", "warehouse", "building"],
    linkedPoiIds: [],
    notes: "Generic industrial backdrop",
  },
  {
    id: "bld_industrial_factory_a",
    displayName: "Industrial Factory",
    category: "building",
    subcategory: "industrial",
    district: "industrial",
    priority: "medium",
    basePrompt: "A cyberpunk factory building with exposed pipes and machinery. Industrial chimney stacks. Caution stripes. Heavy riveted construction.",
    tags: ["industrial", "factory", "building"],
    linkedPoiIds: [],
  },
  {
    id: "bld_industrial_crane_a",
    displayName: "Industrial Crane",
    category: "building",
    subcategory: "infrastructure",
    district: "industrial",
    priority: "medium",
    basePrompt: "A large industrial cargo crane. Yellow/orange hazard colors. Hook suspended. Control cabin at base. Cyberpunk rust and wear.",
    tags: ["industrial", "crane", "prop"],
    linkedPoiIds: [],
  },

  // Corporate District Buildings
  {
    id: "bld_corporate_tower_a",
    displayName: "Corporate Tower",
    category: "building",
    subcategory: "corporate",
    district: "corporate",
    priority: "high",
    basePrompt: "A gleaming corporate skyscraper. Glass and chrome exterior. Blue/white lighting. Corporate logo hologram near top. Very clean aesthetic.",
    tags: ["corporate", "tower", "building"],
    linkedPoiIds: [],
    notes: "Primary corporate backdrop",
  },
  {
    id: "bld_corporate_security_a",
    displayName: "Corporate Security Post",
    category: "building",
    subcategory: "security",
    district: "corporate",
    priority: "medium",
    basePrompt: "A corporate security checkpoint building. Sleek white/blue design. Scanner arch. Camera turrets. Sterile corporate security aesthetic.",
    tags: ["corporate", "security", "building"],
    linkedPoiIds: [],
  },

  // Slums District Buildings
  {
    id: "bld_slums_shack_a",
    displayName: "Slums Shack",
    category: "building",
    subcategory: "residential",
    district: "slums",
    priority: "high",
    basePrompt: "A makeshift slum shack built from salvaged materials. Corrugated metal, tarps, mismatched panels. Neon signs repurposed as walls. Cramped.",
    tags: ["slums", "shack", "building"],
    linkedPoiIds: [],
  },
  {
    id: "bld_slums_bar_a",
    displayName: "Slums Bar",
    category: "building",
    subcategory: "service",
    district: "slums",
    priority: "medium",
    basePrompt: "A seedy slum bar building. Flickering neon sign. Boarded windows. Rough exterior with graffiti. Pink and red lighting accents.",
    tags: ["slums", "bar", "building"],
    linkedPoiIds: [],
  },
  {
    id: "bld_slums_market_stall_a",
    displayName: "Slums Market Stall",
    category: "building",
    subcategory: "service",
    district: "slums",
    priority: "medium",
    basePrompt: "A makeshift market stall in slum style. Canopy made of tarps. Goods displayed on crates. Neon price signs. Cables and wires overhead.",
    tags: ["slums", "market", "building"],
    linkedPoiIds: [],
  },

  // Generic/Multi-district
  {
    id: "bld_generic_wall_section_a",
    displayName: "Generic Wall Section",
    category: "building",
    subcategory: "infrastructure",
    district: "hub",
    priority: "low",
    basePrompt: "A modular wall section for cyberpunk environments. Metal panels with tech details. Can connect to form longer walls.",
    tags: ["generic", "wall", "modular"],
    linkedPoiIds: [],
  },
  {
    id: "bld_generic_platform_a",
    displayName: "Generic Platform",
    category: "building",
    subcategory: "infrastructure",
    district: "hub",
    priority: "low",
    basePrompt: "A raised platform or walkway section. Metal grating floor. Safety railings. Industrial connectors on edges.",
    tags: ["generic", "platform", "modular"],
    linkedPoiIds: [],
  },
];

const PROPS_AND_TERMINALS = [
  // Core Terminals
  {
    id: "prop_term_mission_a",
    displayName: "Mission Board Terminal",
    category: "prop",
    subcategory: "terminal",
    district: "hub",
    priority: "critical",
    basePrompt: "A large mission board terminal with multiple holographic screens. Standing kiosk design. Job listings displayed. Cyberpunk interface aesthetic.",
    tags: ["hub", "terminal", "mission-board"],
    linkedPoiIds: ["poi_mission_board"],
    notes: "Primary quest interface",
  },
  {
    id: "prop_term_loadout_a",
    displayName: "Loadout Terminal",
    category: "prop",
    subcategory: "terminal",
    district: "hub",
    priority: "critical",
    basePrompt: "A loadout and equipment terminal. Holographic display showing gear. Storage compartments below. Player equipment management station.",
    tags: ["hub", "terminal", "loadout"],
    linkedPoiIds: ["poi_loadout"],
    notes: "Inventory management",
  },
  {
    id: "prop_term_city_scan_a",
    displayName: "City Scan Terminal",
    category: "prop",
    subcategory: "terminal",
    district: "hub",
    priority: "high",
    basePrompt: "A city scanning terminal with large holographic city map. Radar dish on top. Multiple screens showing city data and points of interest.",
    tags: ["hub", "terminal", "city-scan"],
    linkedPoiIds: ["poi_city_scan"],
    notes: "City navigation",
  },
  {
    id: "prop_term_ar_settings_a",
    displayName: "AR Settings Terminal",
    category: "prop",
    subcategory: "terminal",
    district: "hub",
    priority: "medium",
    basePrompt: "An AR configuration terminal. Sleek design with eye-tracking sensors. Holographic display showing vision modes and overlays.",
    tags: ["hub", "terminal", "ar-settings"],
    linkedPoiIds: ["poi_ar_settings"],
  },
  {
    id: "prop_term_clinic_a",
    displayName: "Clinic Terminal",
    category: "prop",
    subcategory: "terminal",
    district: "hub",
    priority: "critical",
    basePrompt: "A medical clinic terminal. Diagnostic screens. Medical cross symbol. Clean white/blue aesthetic. Patient data displays.",
    tags: ["clinic", "terminal", "medical"],
    linkedPoiIds: ["poi_clinic_terminal"],
    notes: "Trace cleansing interface",
  },
  {
    id: "prop_term_vendor_a",
    displayName: "Vendor Terminal",
    category: "prop",
    subcategory: "terminal",
    district: "hub",
    priority: "critical",
    basePrompt: "A vendor shop terminal. Product displays around it. Credit scanner. Shopping interface hologram. Cyberpunk retail aesthetic.",
    tags: ["vendor", "terminal", "shop"],
    linkedPoiIds: ["poi_vendor_terminal"],
    notes: "Gear purchasing",
  },
  {
    id: "prop_term_agent_ops_a",
    displayName: "Agent Ops Terminal",
    category: "prop",
    subcategory: "terminal",
    district: "hub",
    priority: "critical",
    basePrompt: "A high-security agent operations terminal. Military/spy aesthetic. Multiple encrypted data streams. Streetdeck interface slot.",
    tags: ["ops", "terminal", "agent"],
    linkedPoiIds: ["poi_ops_terminal"],
    notes: "Streetdeck required",
  },

  // Interactive Props
  {
    id: "prop_data_cache_a",
    displayName: "Data Cache",
    category: "prop",
    subcategory: "loot",
    district: "hub",
    priority: "high",
    basePrompt: "A small data cache container. Glowing edges. Unlocking animation implied. Cyberpunk loot box aesthetic.",
    tags: ["loot", "cache", "prop"],
    linkedPoiIds: [],
    notes: "Existing asset - verify style",
  },
  {
    id: "prop_data_cache_b",
    displayName: "Data Cache (Industrial)",
    category: "prop",
    subcategory: "loot",
    district: "industrial",
    priority: "medium",
    basePrompt: "An industrial data cache. Heavier, more rugged design. Orange hazard markings. Industrial loot container.",
    tags: ["loot", "cache", "industrial"],
    linkedPoiIds: [],
  },
  {
    id: "prop_cred_terminal_a",
    displayName: "Credit Terminal",
    category: "prop",
    subcategory: "terminal",
    district: "hub",
    priority: "medium",
    basePrompt: "A credit/ATM terminal. Holographic balance display. Card slot. Secure transaction aesthetic. Wall-mounted or freestanding.",
    tags: ["terminal", "credits", "prop"],
    linkedPoiIds: [],
  },

  // Ambient Props
  {
    id: "prop_neon_sign_a",
    displayName: "Neon Sign (Generic)",
    category: "prop",
    subcategory: "decor",
    district: "hub",
    priority: "low",
    basePrompt: "A cyberpunk neon sign. Glowing tubes forming abstract shape or text. Wall-mounted. Pink/blue/cyan colors.",
    tags: ["decor", "neon", "sign"],
    linkedPoiIds: [],
  },
  {
    id: "prop_hologram_ad_a",
    displayName: "Hologram Advertisement",
    category: "prop",
    subcategory: "decor",
    district: "corporate",
    priority: "low",
    basePrompt: "A holographic advertisement display. Floating product image. Corporate branding. Rotating animation implied.",
    tags: ["decor", "hologram", "corporate"],
    linkedPoiIds: [],
  },
  {
    id: "prop_trash_pile_a",
    displayName: "Trash Pile",
    category: "prop",
    subcategory: "decor",
    district: "slums",
    priority: "low",
    basePrompt: "A pile of cyberpunk trash and debris. Broken electronics. Discarded containers. Slum environmental detail.",
    tags: ["decor", "trash", "slums"],
    linkedPoiIds: [],
  },
  {
    id: "prop_barrel_a",
    displayName: "Industrial Barrel",
    category: "prop",
    subcategory: "decor",
    district: "industrial",
    priority: "low",
    basePrompt: "An industrial barrel or drum. Metal. Hazard stripes. May have warning labels. Orange rust details.",
    tags: ["decor", "barrel", "industrial"],
    linkedPoiIds: [],
  },
  {
    id: "prop_crate_a",
    displayName: "Cargo Crate",
    category: "prop",
    subcategory: "decor",
    district: "hub",
    priority: "low",
    basePrompt: "A standard cargo crate. Metal construction. Shipping labels. Handle grips. Stackable design.",
    tags: ["decor", "crate", "prop"],
    linkedPoiIds: [],
  },
  {
    id: "prop_street_light_a",
    displayName: "Street Light",
    category: "prop",
    subcategory: "infrastructure",
    district: "hub",
    priority: "medium",
    basePrompt: "A cyberpunk street light. Tall pole with angular lamp head. Neon accent stripe. Illuminated.",
    tags: ["infrastructure", "light", "prop"],
    linkedPoiIds: [],
  },
  {
    id: "prop_bench_a",
    displayName: "Public Bench",
    category: "prop",
    subcategory: "furniture",
    district: "hub",
    priority: "low",
    basePrompt: "A public bench in cyberpunk style. Metal frame. Minimal design. Slightly worn.",
    tags: ["furniture", "bench", "prop"],
    linkedPoiIds: [],
  },
  {
    id: "prop_vending_machine_a",
    displayName: "Vending Machine",
    category: "prop",
    subcategory: "decor",
    district: "hub",
    priority: "medium",
    basePrompt: "A cyberpunk vending machine. Glowing product display. Neon trim. Various drinks or items visible.",
    tags: ["decor", "vending", "prop"],
    linkedPoiIds: [],
  },
  {
    id: "prop_antenna_small_a",
    displayName: "Small Antenna",
    category: "prop",
    subcategory: "infrastructure",
    district: "hub",
    priority: "low",
    basePrompt: "A small communication antenna. Dish or array design. Cables attached. Rooftop installation type.",
    tags: ["infrastructure", "antenna", "prop"],
    linkedPoiIds: [],
    notes: "May have existing Quaternius asset",
  },
  {
    id: "prop_computer_console_a",
    displayName: "Computer Console",
    category: "prop",
    subcategory: "furniture",
    district: "hub",
    priority: "medium",
    basePrompt: "A desktop computer console. Multiple screens. Keyboard and controls. Cyberpunk workstation aesthetic.",
    tags: ["furniture", "computer", "prop"],
    linkedPoiIds: [],
    notes: "May have existing Quaternius asset",
  },
];

const TECH_MAGIC_PROPS = [
  {
    id: "prop_rune_terminal_a",
    displayName: "Rune Terminal",
    category: "prop",
    subcategory: "tech-magic",
    district: "hub",
    priority: "high",
    basePrompt: "A terminal that displays holographic runes. Circuit-pattern sigils floating above it. Teal and purple glows. Magic looks like advanced protocols.",
    tags: ["tech-magic", "terminal", "rune"],
    linkedPoiIds: [],
    notes: "NULL interaction point",
  },
  {
    id: "prop_sigil_pillar_a",
    displayName: "Sigil Pillar",
    category: "prop",
    subcategory: "tech-magic",
    district: "hub",
    priority: "medium",
    basePrompt: "A pillar with glowing sigil patterns. Circuit traces forming mystical glyphs. Emissive purple glow. Tech-magic hybrid aesthetic.",
    tags: ["tech-magic", "pillar", "sigil"],
    linkedPoiIds: [],
  },
  {
    id: "prop_trace_anchor_a",
    displayName: "Trace Anchor",
    category: "prop",
    subcategory: "tech-magic",
    district: "hub",
    priority: "high",
    basePrompt: "A trace anchor device. Geometric shape with holographic field. Used to mark or seal digital traces. Teal glow effect.",
    tags: ["tech-magic", "anchor", "trace"],
    linkedPoiIds: [],
    notes: "Used in Quieting gameplay",
  },
  {
    id: "prop_null_shrine_a",
    displayName: "NULL Shrine",
    category: "prop",
    subcategory: "tech-magic",
    district: "hub",
    priority: "medium",
    basePrompt: "A small shrine or altar to NULL entity. Holographic void symbol. Tech-mystical aesthetic. Purple and black with teal accents.",
    tags: ["tech-magic", "shrine", "null"],
    linkedPoiIds: [],
    notes: "Easter egg / lore prop",
  },
  {
    id: "prop_ether_gate_a",
    displayName: "Ether Gate",
    category: "prop",
    subcategory: "tech-magic",
    district: "hub",
    priority: "high",
    basePrompt: "A portal gate to the Ether plane. Circular frame with holographic membrane. Circuit runes around edge. Purple and teal energy effect.",
    tags: ["tech-magic", "gate", "ether"],
    linkedPoiIds: [],
    notes: "Digital plane entrance",
  },
  {
    id: "prop_taint_crystal_a",
    displayName: "Taint Crystal",
    category: "prop",
    subcategory: "tech-magic",
    district: "hub",
    priority: "medium",
    basePrompt: "A crystalline data structure corrupted by taint. Angular geometry. Red/purple corruption patterns. Ether residue visual.",
    tags: ["tech-magic", "crystal", "taint"],
    linkedPoiIds: [],
    notes: "Quest objective item",
  },
  {
    id: "prop_module_slot_a",
    displayName: "Module Slot",
    category: "prop",
    subcategory: "tech-magic",
    district: "hub",
    priority: "medium",
    basePrompt: "A module installation slot. Geometric socket with holographic guides. Accepts upgrade modules. Teal interface glow.",
    tags: ["tech-magic", "module", "upgrade"],
    linkedPoiIds: [],
  },
  {
    id: "prop_containment_shard_a",
    displayName: "Containment Shard",
    category: "prop",
    subcategory: "tech-magic",
    district: "hub",
    priority: "high",
    basePrompt: "A containment shard artifact. Angular crystalline structure. Holds trapped data/energy. Purple glow with circuit patterns.",
    tags: ["tech-magic", "shard", "quest-item"],
    linkedPoiIds: [],
    notes: "Quest objective - ICE Wall break",
  },
];

const NPCS_NAMED = [
  {
    id: "npc_named_rook_a",
    displayName: "Rook Vance",
    category: "npc",
    subcategory: "named",
    district: "hub",
    race: "human",
    priority: "critical",
    basePrompt: "Rook Vance, a weathered human male fixer. Mid-40s. Cyberpunk street wear. Confident posture. Slight smirk. Visible cybernetic arm implant.",
    tags: ["npc", "named", "fixer", "human"],
    linkedPoiIds: ["npc_rook_vance"],
    notes: "Existing asset - verify style match",
  },
  {
    id: "npc_named_ashline_a",
    displayName: "Ashline",
    category: "npc",
    subcategory: "named",
    district: "hub",
    race: "elf",
    priority: "high",
    basePrompt: "Ashline, an elf female fixer. Slender build, pointed ears. Sharp angular features. Cyberpunk street fashion. Cool, calculating expression. Subtle facial tattoos.",
    tags: ["npc", "named", "fixer", "elf"],
    linkedPoiIds: [],
    questDependencies: ["mid-crew-001-ashline-favor"],
    notes: "Key ally - Raise Crew questline",
  },
  {
    id: "npc_named_yarrow_a",
    displayName: "Yarrow",
    category: "npc",
    subcategory: "named",
    district: "hub",
    race: "ork",
    priority: "high",
    basePrompt: "Yarrow, an ork male technician. Stocky build with tusks. Greenish skin. Grease-stained work clothes. Tool belt. Friendly but guarded expression.",
    tags: ["npc", "named", "technician", "ork"],
    linkedPoiIds: [],
    questDependencies: ["mid-crew-002-yarrow-access"],
    notes: "Tech ally - Raise Crew questline",
  },
  {
    id: "npc_named_lira_a",
    displayName: "Lira",
    category: "npc",
    subcategory: "named",
    district: "hub",
    race: "human",
    priority: "critical",
    basePrompt: "Lira, a human female medic. Clean medical uniform. Cyberpunk clinic aesthetic. Calm, professional demeanor. Subtle cyber-eye implant.",
    tags: ["npc", "named", "medic", "human"],
    linkedPoiIds: ["poi_clinic_terminal"],
    notes: "Clinic operator - warns about NULL",
  },
  {
    id: "npc_named_null_avatar_a",
    displayName: "NULL Avatar",
    category: "npc",
    subcategory: "named",
    district: "hub",
    race: "human",
    priority: "critical",
    basePrompt: "NULL entity avatar. Humanoid silhouette made of holographic static and void patterns. No distinct features. Purple and black with teal data streams. Ethereal presence.",
    tags: ["npc", "named", "entity", "null"],
    linkedPoiIds: [],
    notes: "Ether entity - speaks in imperatives",
  },
  {
    id: "npc_named_runner_a",
    displayName: "Yard Runner",
    category: "npc",
    subcategory: "named",
    district: "hub",
    race: "human",
    priority: "high",
    basePrompt: "Yard Runner, a young human messenger. Athletic build. Hooded jacket. Quick, alert posture. Runner gear - light and mobile.",
    tags: ["npc", "named", "runner", "human"],
    linkedPoiIds: ["npc_yard_runner"],
    notes: "Existing asset - verify style match",
  },
  {
    id: "npc_named_vendor_a",
    displayName: "Vendor Operator",
    category: "npc",
    subcategory: "named",
    district: "hub",
    race: "dwarf",
    priority: "medium",
    basePrompt: "A dwarf vendor operator. Short, stocky build. Merchant apron. Cyberpunk retail aesthetic. Shrewd expression. Counting gesture or merchandise handling.",
    tags: ["npc", "named", "vendor", "dwarf"],
    linkedPoiIds: ["poi_vendor_terminal"],
  },
  {
    id: "npc_named_corp_agent_a",
    displayName: "Corporate Agent",
    category: "npc",
    subcategory: "named",
    district: "corporate",
    race: "human",
    priority: "medium",
    basePrompt: "A corporate security agent. Sleek suit. Earpiece. Sunglasses or visor. Clean-cut appearance. Intimidating professional stance.",
    tags: ["npc", "named", "corporate", "human"],
    linkedPoiIds: [],
    notes: "Antagonist faction representative",
  },
  {
    id: "npc_named_slum_boss_a",
    displayName: "Slum Boss",
    category: "npc",
    subcategory: "named",
    district: "slums",
    race: "troll",
    priority: "medium",
    basePrompt: "A troll crime boss. Very large with horns. Expensive but worn clothing. Intimidating presence. Seated on makeshift throne or standing dominant.",
    tags: ["npc", "named", "boss", "troll"],
    linkedPoiIds: [],
    notes: "Optional side content",
  },
];

const NPCS_CITIZENS = [
  // Hub Citizens
  {
    id: "npc_citizen_hub_human_a",
    displayName: "Hub Citizen (Human A)",
    category: "npc",
    subcategory: "citizen",
    district: "hub",
    race: "human",
    priority: "low",
    basePrompt: "A generic human citizen in cyberpunk casual clothes. Neutral expression. Standing idle pose.",
    tags: ["npc", "citizen", "human", "hub"],
    linkedPoiIds: [],
  },
  {
    id: "npc_citizen_hub_human_b",
    displayName: "Hub Citizen (Human B)",
    category: "npc",
    subcategory: "citizen",
    district: "hub",
    race: "human",
    priority: "low",
    basePrompt: "A human citizen with different outfit. Worker clothes. Cyberpunk casual.",
    tags: ["npc", "citizen", "human", "hub"],
    linkedPoiIds: [],
  },
  {
    id: "npc_citizen_hub_elf_a",
    displayName: "Hub Citizen (Elf A)",
    category: "npc",
    subcategory: "citizen",
    district: "hub",
    race: "elf",
    priority: "low",
    basePrompt: "An elf citizen in cyberpunk fashion. Slender, pointed ears. Elegant but casual clothing.",
    tags: ["npc", "citizen", "elf", "hub"],
    linkedPoiIds: [],
  },
  {
    id: "npc_citizen_hub_ork_a",
    displayName: "Hub Citizen (Ork A)",
    category: "npc",
    subcategory: "citizen",
    district: "hub",
    race: "ork",
    priority: "low",
    basePrompt: "An ork citizen. Stocky with tusks. Casual work clothes. Cyberpunk style.",
    tags: ["npc", "citizen", "ork", "hub"],
    linkedPoiIds: [],
  },
  {
    id: "npc_citizen_hub_dwarf_a",
    displayName: "Hub Citizen (Dwarf A)",
    category: "npc",
    subcategory: "citizen",
    district: "hub",
    race: "dwarf",
    priority: "low",
    basePrompt: "A dwarf citizen. Short, stocky build. Practical clothes. Cyberpunk aesthetic.",
    tags: ["npc", "citizen", "dwarf", "hub"],
    linkedPoiIds: [],
  },

  // Industrial Citizens
  {
    id: "npc_worker_industrial_ork_a",
    displayName: "Industrial Worker (Ork)",
    category: "npc",
    subcategory: "citizen",
    district: "industrial",
    race: "ork",
    priority: "low",
    basePrompt: "An ork industrial worker. Hard hat. Work jumpsuit. Heavy gloves. Industrial labor aesthetic.",
    tags: ["npc", "citizen", "ork", "industrial"],
    linkedPoiIds: [],
  },
  {
    id: "npc_worker_industrial_dwarf_a",
    displayName: "Industrial Worker (Dwarf)",
    category: "npc",
    subcategory: "citizen",
    district: "industrial",
    race: "dwarf",
    priority: "low",
    basePrompt: "A dwarf industrial worker. Welding gear. Work clothes. Tool belt. Competent stance.",
    tags: ["npc", "citizen", "dwarf", "industrial"],
    linkedPoiIds: [],
  },
  {
    id: "npc_worker_industrial_troll_a",
    displayName: "Industrial Worker (Troll)",
    category: "npc",
    subcategory: "citizen",
    district: "industrial",
    race: "troll",
    priority: "low",
    basePrompt: "A troll heavy laborer. Very large with horns. Industrial work gear. Carrying or lifting pose implied.",
    tags: ["npc", "citizen", "troll", "industrial"],
    linkedPoiIds: [],
  },
  {
    id: "npc_worker_industrial_human_a",
    displayName: "Industrial Worker (Human)",
    category: "npc",
    subcategory: "citizen",
    district: "industrial",
    race: "human",
    priority: "low",
    basePrompt: "A human factory worker. Safety vest. Hard hat. Clipboard or tool. Supervisor or line worker.",
    tags: ["npc", "citizen", "human", "industrial"],
    linkedPoiIds: [],
  },

  // Corporate Citizens
  {
    id: "npc_corp_worker_human_a",
    displayName: "Corporate Worker (Human A)",
    category: "npc",
    subcategory: "citizen",
    district: "corporate",
    race: "human",
    priority: "low",
    basePrompt: "A human corporate office worker. Business casual. Clean appearance. Professional posture.",
    tags: ["npc", "citizen", "human", "corporate"],
    linkedPoiIds: [],
  },
  {
    id: "npc_corp_worker_human_b",
    displayName: "Corporate Worker (Human B)",
    category: "npc",
    subcategory: "citizen",
    district: "corporate",
    race: "human",
    priority: "low",
    basePrompt: "A human corporate executive type. Suit. Confident posture. Upscale cyberpunk fashion.",
    tags: ["npc", "citizen", "human", "corporate"],
    linkedPoiIds: [],
  },
  {
    id: "npc_corp_worker_elf_a",
    displayName: "Corporate Worker (Elf)",
    category: "npc",
    subcategory: "citizen",
    district: "corporate",
    race: "elf",
    priority: "low",
    basePrompt: "An elf corporate professional. Elegant suit. Pointed ears. Graceful, confident stance.",
    tags: ["npc", "citizen", "elf", "corporate"],
    linkedPoiIds: [],
  },
  {
    id: "npc_corp_security_human_a",
    displayName: "Corporate Security (Human)",
    category: "npc",
    subcategory: "citizen",
    district: "corporate",
    race: "human",
    priority: "medium",
    basePrompt: "A corporate security guard. Tactical uniform. Helmet. Armed stance. Professional security aesthetic.",
    tags: ["npc", "citizen", "human", "corporate", "security"],
    linkedPoiIds: [],
  },

  // Slums Citizens
  {
    id: "npc_slum_dweller_human_a",
    displayName: "Slum Dweller (Human)",
    category: "npc",
    subcategory: "citizen",
    district: "slums",
    race: "human",
    priority: "low",
    basePrompt: "A human slum resident. Worn, patched clothing. Tired but resilient expression. Cyberpunk poverty aesthetic.",
    tags: ["npc", "citizen", "human", "slums"],
    linkedPoiIds: [],
  },
  {
    id: "npc_slum_dweller_ork_a",
    displayName: "Slum Dweller (Ork)",
    category: "npc",
    subcategory: "citizen",
    district: "slums",
    race: "ork",
    priority: "low",
    basePrompt: "An ork slum resident. Rough, practical clothing. Tusks. Street-smart appearance.",
    tags: ["npc", "citizen", "ork", "slums"],
    linkedPoiIds: [],
  },
  {
    id: "npc_slum_dweller_troll_a",
    displayName: "Slum Dweller (Troll)",
    category: "npc",
    subcategory: "citizen",
    district: "slums",
    race: "troll",
    priority: "low",
    basePrompt: "A troll slum resident. Large with horns. Makeshift armor or clothing. Intimidating but not hostile.",
    tags: ["npc", "citizen", "troll", "slums"],
    linkedPoiIds: [],
  },
  {
    id: "npc_slum_vendor_human_a",
    displayName: "Slum Vendor (Human)",
    category: "npc",
    subcategory: "citizen",
    district: "slums",
    race: "human",
    priority: "low",
    basePrompt: "A human black market vendor. Hooded jacket. Suspicious demeanor. Displaying wares gesture.",
    tags: ["npc", "citizen", "human", "slums", "vendor"],
    linkedPoiIds: [],
  },
  {
    id: "npc_slum_gang_ork_a",
    displayName: "Slum Gang Member (Ork)",
    category: "npc",
    subcategory: "citizen",
    district: "slums",
    race: "ork",
    priority: "low",
    basePrompt: "An ork gang member. Street gang colors/markings. Aggressive stance. Cyberpunk street fashion.",
    tags: ["npc", "citizen", "ork", "slums", "gang"],
    linkedPoiIds: [],
  },
  {
    id: "npc_slum_gang_human_a",
    displayName: "Slum Gang Member (Human)",
    category: "npc",
    subcategory: "citizen",
    district: "slums",
    race: "human",
    priority: "low",
    basePrompt: "A human gang member. Street gang aesthetic. Hooded. Intimidating posture.",
    tags: ["npc", "citizen", "human", "slums", "gang"],
    linkedPoiIds: [],
  },
  {
    id: "npc_slum_child_a",
    displayName: "Slum Child",
    category: "npc",
    subcategory: "citizen",
    district: "slums",
    race: "human",
    priority: "low",
    basePrompt: "A street child in the slums. Ragged clothes. Curious but cautious expression. Small stature.",
    tags: ["npc", "citizen", "human", "slums", "child"],
    linkedPoiIds: [],
  },
];

const ICE_AND_ENEMIES = [
  {
    id: "ice_sentry_basic_a",
    displayName: "ICE Sentry (Basic)",
    category: "ice",
    subcategory: "sentry",
    district: "hub",
    priority: "critical",
    basePrompt: "A basic ICE sentry program. Geometric floating shape. Glowing red/orange eyes or sensors. Hostile digital entity. Tech-magic patrol unit.",
    tags: ["ice", "sentry", "enemy", "basic"],
    linkedPoiIds: [],
    notes: "Existing asset - verify style",
  },
  {
    id: "ice_sentry_heavy_a",
    displayName: "ICE Sentry (Heavy)",
    category: "ice",
    subcategory: "sentry",
    district: "hub",
    priority: "high",
    basePrompt: "A heavy ICE sentry. Larger, more armored geometric form. Multiple sensor arrays. Aggressive patrol stance. Red warning lights.",
    tags: ["ice", "sentry", "enemy", "heavy"],
    linkedPoiIds: [],
  },
  {
    id: "ice_tracer_a",
    displayName: "ICE Tracer",
    category: "ice",
    subcategory: "tracer",
    district: "hub",
    priority: "high",
    basePrompt: "An ICE tracer program. Fast, streamlined form. Tracking sensors. Orange/yellow pursuit aesthetic. Digital hunter entity.",
    tags: ["ice", "tracer", "enemy"],
    linkedPoiIds: [],
    notes: "Trace mechanic enemy",
  },
  {
    id: "ice_wall_section_a",
    displayName: "ICE Wall Section",
    category: "ice",
    subcategory: "barrier",
    district: "hub",
    priority: "high",
    basePrompt: "An ICE wall barrier section. Solid geometric barrier with warning patterns. Red/black. Digital firewall visualization.",
    tags: ["ice", "wall", "barrier"],
    linkedPoiIds: [],
    notes: "ICE Wall break objective",
  },
  {
    id: "ice_watcher_a",
    displayName: "ICE Watcher",
    category: "ice",
    subcategory: "surveillance",
    district: "corporate",
    priority: "medium",
    basePrompt: "An ICE watcher surveillance unit. Eye-like sensor array. Floating observation platform. Corporate security aesthetic. Blue/white.",
    tags: ["ice", "watcher", "surveillance"],
    linkedPoiIds: [],
    notes: "Promise objective - 'Spare a watcher'",
  },
  {
    id: "ice_daemon_a",
    displayName: "ICE Daemon",
    category: "ice",
    subcategory: "daemon",
    district: "hub",
    priority: "critical",
    basePrompt: "An ICE daemon program. Corrupted, glitchy appearance. Multiple forms overlapping. Purple/red taint corruption. Boss-level threat.",
    tags: ["ice", "daemon", "enemy", "boss"],
    linkedPoiIds: [],
    notes: "Q001 objective - clear daemon",
  },
  {
    id: "ice_node_a",
    displayName: "ICE Node",
    category: "ice",
    subcategory: "node",
    district: "hub",
    priority: "medium",
    basePrompt: "An ICE network node. Floating data hub. Connection points. Processing unit aesthetic. Neutral until triggered.",
    tags: ["ice", "node", "objective"],
    linkedPoiIds: [],
  },
];

const MARKERS = [
  {
    id: "marker_quest_objective_a",
    displayName: "Quest Objective Marker",
    category: "marker",
    subcategory: "quest",
    district: "hub",
    priority: "high",
    basePrompt: "A floating quest objective marker. Holographic arrow or diamond shape. Pulsing glow effect. Yellow/gold color.",
    tags: ["marker", "quest", "ui"],
    linkedPoiIds: [],
    notes: "3D UI element",
  },
  {
    id: "marker_waypoint_a",
    displayName: "Waypoint Marker",
    category: "marker",
    subcategory: "navigation",
    district: "hub",
    priority: "medium",
    basePrompt: "A waypoint navigation marker. Vertical beam or pillar of light. Teal/cyan color. Map destination indicator.",
    tags: ["marker", "navigation", "ui"],
    linkedPoiIds: [],
  },
  {
    id: "marker_danger_a",
    displayName: "Danger Zone Marker",
    category: "marker",
    subcategory: "warning",
    district: "hub",
    priority: "medium",
    basePrompt: "A danger zone warning marker. Red/orange pulsing hologram. Warning symbol. Hazard indicator.",
    tags: ["marker", "danger", "ui"],
    linkedPoiIds: [],
  },
  {
    id: "marker_loot_a",
    displayName: "Loot Marker",
    category: "marker",
    subcategory: "loot",
    district: "hub",
    priority: "medium",
    basePrompt: "A loot highlight marker. Small floating indicator. Green glow. Collectible item highlight.",
    tags: ["marker", "loot", "ui"],
    linkedPoiIds: [],
  },
];

const ENVIRONMENT = [
  {
    id: "env_ground_hub_a",
    displayName: "Hub Ground Tile",
    category: "environment",
    subcategory: "ground",
    district: "hub",
    priority: "high",
    basePrompt: "A ground tile for the hub area. Metal plating with drainage grates. Neutral cyberpunk flooring. Can tile seamlessly.",
    tags: ["environment", "ground", "hub"],
    linkedPoiIds: [],
  },
  {
    id: "env_ground_industrial_a",
    displayName: "Industrial Ground Tile",
    category: "environment",
    subcategory: "ground",
    district: "industrial",
    priority: "medium",
    basePrompt: "Industrial ground tile. Concrete with oil stains. Yellow hazard markings. Industrial flooring.",
    tags: ["environment", "ground", "industrial"],
    linkedPoiIds: [],
  },
  {
    id: "env_ground_corporate_a",
    displayName: "Corporate Ground Tile",
    category: "environment",
    subcategory: "ground",
    district: "corporate",
    priority: "medium",
    basePrompt: "Corporate plaza ground tile. Clean white/grey. Subtle grid pattern. High-end flooring.",
    tags: ["environment", "ground", "corporate"],
    linkedPoiIds: [],
  },
  {
    id: "env_ground_slums_a",
    displayName: "Slums Ground Tile",
    category: "environment",
    subcategory: "ground",
    district: "slums",
    priority: "medium",
    basePrompt: "Slums ground tile. Cracked concrete. Debris. Puddles implied. Urban decay flooring.",
    tags: ["environment", "ground", "slums"],
    linkedPoiIds: [],
  },
  {
    id: "env_skybox_day_a",
    displayName: "Skybox (Day)",
    category: "environment",
    subcategory: "skybox",
    district: "hub",
    priority: "high",
    basePrompt: "A cyberpunk city skybox for daytime. Smoggy sky. Distant towers. Neon signs visible through haze. Grey-blue atmosphere.",
    tags: ["environment", "skybox", "day"],
    linkedPoiIds: [],
  },
  {
    id: "env_skybox_night_a",
    displayName: "Skybox (Night)",
    category: "environment",
    subcategory: "skybox",
    district: "hub",
    priority: "medium",
    basePrompt: "A cyberpunk city skybox for nighttime. Dark sky. Neon glow from below. City lights. Rain-implied atmosphere.",
    tags: ["environment", "skybox", "night"],
    linkedPoiIds: [],
  },
  {
    id: "env_ether_backdrop_a",
    displayName: "Ether Backdrop",
    category: "environment",
    subcategory: "backdrop",
    district: "hub",
    priority: "high",
    basePrompt: "A digital Ether plane backdrop. Abstract void with data streams. Purple and teal. Grid patterns fading to infinity. Digital dimension aesthetic.",
    tags: ["environment", "ether", "backdrop"],
    linkedPoiIds: [],
    notes: "Ether combat arena background",
  },
];

// =============================================================================
// Catalog Generation
// =============================================================================

function loadExistingManifest() {
  try {
    const content = readFileSync(MANIFEST_PATH, "utf-8");
    return JSON.parse(content);
  } catch (error) {
    console.warn("Could not load existing manifest:", error.message);
    return { assets: [] };
  }
}

function generateCatalog() {
  const allAssets = [
    ...BUILDINGS_AND_STRUCTURES,
    ...PROPS_AND_TERMINALS,
    ...TECH_MAGIC_PROPS,
    ...NPCS_NAMED,
    ...NPCS_CITIZENS,
    ...ICE_AND_ENEMIES,
    ...MARKERS,
    ...ENVIRONMENT,
  ];

  // Add defaults
  const requirements = allAssets.map((asset) => ({
    ...asset,
    tags: asset.tags || [],
    linkedPoiIds: asset.linkedPoiIds || [],
    questDependencies: asset.questDependencies || [],
    pivot: asset.pivot || "base",
    collider: asset.collider || (asset.category === "npc" ? "capsule" : "box"),
  }));

  const existingManifest = loadExistingManifest();
  const existingIds = new Set(existingManifest.assets.map((a) => a.id));

  // Mark which assets already exist
  requirements.forEach((req) => {
    req.existsInManifest = existingIds.has(req.id);
  });

  const catalog = {
    themeId: "cipherphall",
    version: "1.0.0",
    generatedAt: new Date().toISOString(),
    stats: {
      total: requirements.length,
      byCategory: {},
      byPriority: {},
      byDistrict: {},
      existing: requirements.filter((r) => r.existsInManifest).length,
      new: requirements.filter((r) => !r.existsInManifest).length,
    },
    requirements,
  };

  // Calculate stats
  requirements.forEach((req) => {
    catalog.stats.byCategory[req.category] = (catalog.stats.byCategory[req.category] || 0) + 1;
    catalog.stats.byPriority[req.priority] = (catalog.stats.byPriority[req.priority] || 0) + 1;
    if (req.district) {
      catalog.stats.byDistrict[req.district] = (catalog.stats.byDistrict[req.district] || 0) + 1;
    }
  });

  return catalog;
}

function main() {
  console.log("Generating asset catalog for Cipherphall...\n");

  const catalog = generateCatalog();

  // Ensure output directory exists
  const outputDir = dirname(OUTPUT_PATH);
  if (!existsSync(outputDir)) {
    mkdirSync(outputDir, { recursive: true });
  }

  // Write catalog
  writeFileSync(OUTPUT_PATH, JSON.stringify(catalog, null, 2));

  // Print summary
  console.log("Asset Catalog Generated");
  console.log("========================");
  console.log(`Total assets: ${catalog.stats.total}`);
  console.log(`Existing: ${catalog.stats.existing}`);
  console.log(`New: ${catalog.stats.new}`);
  console.log("");
  console.log("By Category:");
  Object.entries(catalog.stats.byCategory).forEach(([cat, count]) => {
    console.log(`  ${cat}: ${count}`);
  });
  console.log("");
  console.log("By Priority:");
  Object.entries(catalog.stats.byPriority).forEach(([pri, count]) => {
    console.log(`  ${pri}: ${count}`);
  });
  console.log("");
  console.log("By District:");
  Object.entries(catalog.stats.byDistrict).forEach(([dist, count]) => {
    console.log(`  ${dist}: ${count}`);
  });
  console.log("");
  console.log(`Output: ${OUTPUT_PATH}`);
}

main();
