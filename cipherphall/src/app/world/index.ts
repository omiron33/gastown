/**
 * World Module
 *
 * Exports for 3D world components and utilities.
 */

// Interior templates
export {
  INTERIOR_TEMPLATES,
  SMALL_SHOP_TEMPLATE,
  CLINIC_TEMPLATE,
  OPS_ROOM_TEMPLATE,
  APARTMENT_STAIRWELL_TEMPLATE,
  WAREHOUSE_TEMPLATE,
  SERVER_ROOM_TEMPLATE,
  getTemplate,
  listTemplates,
  createTemplateVariant,
  generateTemplateColliders,
  getTemplateBounds,
} from "./interiorTemplates";

export type { InteriorTemplate } from "./interiorTemplates";

// POI definitions
export {
  HUB_POIS,
  HUB_NPCS,
  HUB_GATES,
  HUB_PORTALS,
  HUB_SCENE_PORTALS,
  INTERIOR_POIS,
  INTERIOR_PORTALS,
  HUB_SPAWN,
  DISTRICT_SPAWN,
} from "./poi";

export type {
  InteractableDefinition,
  InteractableKind,
  TerminalAppId,
  SceneId,
} from "./poi";
