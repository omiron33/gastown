export interface CityEntity {
  id: string;
  type: "building" | "prop" | "npc" | "marker";
  districtId: string;
}
