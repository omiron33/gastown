/**
 * Interior Templates Library
 *
 * Reusable interior templates for different POI types.
 * Templates define:
 * - Dimensions and layout
 * - Color scheme (floor, wall, accent, light)
 * - Prop placement rules
 * - Terminal and exit positions
 */

export type InteriorTemplate = {
  id: string;
  label: string;
  description: string;
  // Dimensions
  width: number;
  depth: number;
  height: number;
  // Color scheme
  floor: string;
  wall: string;
  accent: string;
  light: string;
  // Door configuration
  doorWidth: number;
  doorHeight: number;
  // Terminal placement (relative to room)
  terminalPosition: [number, number, number];
  terminalRotation?: number;
  // Exit portal position
  exitPosition: [number, number, number];
  // Optional prop positions
  props?: {
    id: string;
    position: [number, number, number];
    rotation?: number;
    color?: string;
  }[];
};

// =============================================================================
// Predefined Templates
// =============================================================================

/**
 * Small Shop Template
 * Compact 1-room interior for vendors and small merchants
 */
export const SMALL_SHOP_TEMPLATE: InteriorTemplate = {
  id: "small_shop",
  label: "Small Shop",
  description: "Compact shop interior with counter and display area",
  width: 10,
  depth: 8,
  height: 2.8,
  floor: "#191f26",
  wall: "#242b33",
  accent: "#d9a25f",
  light: "#f0d6a5",
  doorWidth: 2.2,
  doorHeight: 2.2,
  terminalPosition: [0, 0, 1.2],
  exitPosition: [0, 0, -3.2],
  props: [
    { id: "counter", position: [0, 0.5, 1.5], color: "#1e262f" },
    { id: "shelf_left", position: [-3.5, 1.2, 2.5], color: "#2a333c" },
    { id: "shelf_right", position: [3.5, 1.2, 2.5], color: "#2a333c" },
    { id: "light_overhead", position: [0, 2.6, 0], color: "#f0d6a5" },
  ],
};

/**
 * Clinic Template
 * Medical/tech facility with examination area
 */
export const CLINIC_TEMPLATE: InteriorTemplate = {
  id: "clinic",
  label: "Clinic",
  description: "Medical facility with examination terminal and recovery area",
  width: 12,
  depth: 10,
  height: 3,
  floor: "#142028",
  wall: "#1e2b33",
  accent: "#3bb6c1",
  light: "#9be6ff",
  doorWidth: 2.4,
  doorHeight: 2.4,
  terminalPosition: [0, 0, 1.4],
  exitPosition: [0, 0, -3.6],
  props: [
    { id: "exam_bed", position: [-3, 0.4, 2], color: "#0d1820" },
    { id: "med_cabinet", position: [4, 1.2, 3.5], color: "#1a2530" },
    { id: "monitor_left", position: [-2, 1.4, 3.8], color: "#3bb6c1" },
    { id: "monitor_right", position: [2, 1.4, 3.8], color: "#3bb6c1" },
    { id: "light_panel", position: [0, 2.8, 0], color: "#9be6ff" },
  ],
};

/**
 * Ops Room Template
 * Tactical operations center with multiple workstations
 */
export const OPS_ROOM_TEMPLATE: InteriorTemplate = {
  id: "ops_room",
  label: "Ops Room",
  description: "Tactical operations center with mission briefing area",
  width: 12,
  depth: 10,
  height: 3,
  floor: "#161c22",
  wall: "#1e262f",
  accent: "#f26c6c",
  light: "#ffb0b0",
  doorWidth: 2.4,
  doorHeight: 2.4,
  terminalPosition: [0, 0, 1.2],
  exitPosition: [0, 0, -3.6],
  props: [
    { id: "briefing_table", position: [0, 0.5, 2.5], color: "#141a20" },
    { id: "holo_projector", position: [0, 1.8, 2.5], color: "#f26c6c" },
    { id: "workstation_left", position: [-4, 0.9, 3], color: "#1a2028" },
    { id: "workstation_right", position: [4, 0.9, 3], color: "#1a2028" },
    { id: "status_board", position: [0, 2.2, 4.2], color: "#f26c6c" },
  ],
};

/**
 * Apartment Stairwell Template
 * Vertical transition space with landings
 */
export const APARTMENT_STAIRWELL_TEMPLATE: InteriorTemplate = {
  id: "apartment_stairwell",
  label: "Stairwell",
  description: "Multi-story stairwell with landing areas",
  width: 6,
  depth: 8,
  height: 4,
  floor: "#1a1f26",
  wall: "#222830",
  accent: "#4a8090",
  light: "#8cc4d4",
  doorWidth: 1.8,
  doorHeight: 2.0,
  terminalPosition: [0, 0, 1],
  exitPosition: [0, 0, -3],
  props: [
    { id: "railing", position: [0, 0.9, 2], color: "#3a4550" },
    { id: "floor_number", position: [2, 2, 3.5], color: "#4a8090" },
    { id: "emergency_light", position: [0, 3.8, 0], color: "#8cc4d4" },
  ],
};

/**
 * Warehouse Template
 * Large industrial space for storage and logistics
 */
export const WAREHOUSE_TEMPLATE: InteriorTemplate = {
  id: "warehouse",
  label: "Warehouse",
  description: "Industrial storage space with cargo areas",
  width: 16,
  depth: 14,
  height: 4.5,
  floor: "#12181e",
  wall: "#1a2228",
  accent: "#7a8894",
  light: "#b0c4d0",
  doorWidth: 3.0,
  doorHeight: 3.0,
  terminalPosition: [0, 0, 2],
  exitPosition: [0, 0, -5.5],
  props: [
    { id: "cargo_stack_a", position: [-5, 1.5, 4], color: "#262e38" },
    { id: "cargo_stack_b", position: [5, 1.2, 3], color: "#262e38" },
    { id: "forklift", position: [2, 0.6, 0], color: "#3a4550" },
    { id: "industrial_light_a", position: [-4, 4.2, 0], color: "#b0c4d0" },
    { id: "industrial_light_b", position: [4, 4.2, 0], color: "#b0c4d0" },
  ],
};

/**
 * Server Room Template
 * High-tech data center interior
 */
export const SERVER_ROOM_TEMPLATE: InteriorTemplate = {
  id: "server_room",
  label: "Server Room",
  description: "Data center with server racks and cooling systems",
  width: 10,
  depth: 12,
  height: 3.2,
  floor: "#0a1018",
  wall: "#141c24",
  accent: "#00ff88",
  light: "#66ffbb",
  doorWidth: 2.0,
  doorHeight: 2.2,
  terminalPosition: [0, 0, 1.5],
  exitPosition: [0, 0, -5],
  props: [
    { id: "rack_row_a", position: [-3, 1.5, 2], color: "#0f1820" },
    { id: "rack_row_b", position: [3, 1.5, 2], color: "#0f1820" },
    { id: "cooling_unit", position: [0, 1, 5], color: "#1a2530" },
    { id: "status_lights", position: [0, 2.8, 0], color: "#00ff88" },
  ],
};

// =============================================================================
// Template Registry
// =============================================================================

export const INTERIOR_TEMPLATES: Record<string, InteriorTemplate> = {
  small_shop: SMALL_SHOP_TEMPLATE,
  clinic: CLINIC_TEMPLATE,
  ops_room: OPS_ROOM_TEMPLATE,
  apartment_stairwell: APARTMENT_STAIRWELL_TEMPLATE,
  warehouse: WAREHOUSE_TEMPLATE,
  server_room: SERVER_ROOM_TEMPLATE,
};

// =============================================================================
// Template Utilities
// =============================================================================

/**
 * Get a template by ID
 */
export const getTemplate = (templateId: string): InteriorTemplate | null => {
  return INTERIOR_TEMPLATES[templateId] ?? null;
};

/**
 * List all available templates
 */
export const listTemplates = (): { id: string; label: string; description: string }[] => {
  return Object.values(INTERIOR_TEMPLATES).map((t) => ({
    id: t.id,
    label: t.label,
    description: t.description,
  }));
};

/**
 * Create a customized template variant
 */
export const createTemplateVariant = (
  baseTemplateId: string,
  overrides: Partial<InteriorTemplate>
): InteriorTemplate | null => {
  const base = getTemplate(baseTemplateId);
  if (!base) return null;
  return {
    ...base,
    ...overrides,
    id: overrides.id ?? `${base.id}_variant`,
  };
};

/**
 * Generate collider rects for a template
 */
export const generateTemplateColliders = (
  template: InteriorTemplate
): { x: number; z: number; w: number; d: number; label: string }[] => {
  const wallThickness = 0.4;
  const halfW = template.width / 2;
  const halfD = template.depth / 2;
  const doorGap = (template.width - template.doorWidth) / 2;

  return [
    // Back wall
    {
      x: 0,
      z: halfD - wallThickness / 2,
      w: template.width,
      d: wallThickness,
      label: "back_wall",
    },
    // Left wall
    {
      x: -halfW + wallThickness / 2,
      z: 0,
      w: wallThickness,
      d: template.depth,
      label: "left_wall",
    },
    // Right wall
    {
      x: halfW - wallThickness / 2,
      z: 0,
      w: wallThickness,
      d: template.depth,
      label: "right_wall",
    },
    // Front left wall segment
    {
      x: -template.doorWidth / 2 - doorGap / 2,
      z: -halfD + wallThickness / 2,
      w: doorGap,
      d: wallThickness,
      label: "front_left_wall",
    },
    // Front right wall segment
    {
      x: template.doorWidth / 2 + doorGap / 2,
      z: -halfD + wallThickness / 2,
      w: doorGap,
      d: wallThickness,
      label: "front_right_wall",
    },
  ];
};

/**
 * Get bounds for a template (for camera clamping)
 */
export const getTemplateBounds = (
  template: InteriorTemplate
): { minX: number; maxX: number; minZ: number; maxZ: number } => {
  const margin = 0.5;
  return {
    minX: -template.width / 2 + margin,
    maxX: template.width / 2 - margin,
    minZ: -template.depth / 2 + margin,
    maxZ: template.depth / 2 - margin,
  };
};
