// src/app/gear/components/EquipmentPanel.tsx
// WoW-style paper doll equipment panel with 10 slots

import React, { useCallback } from "react";
import type { GearItem, GearSlot } from "../types";
import { GEAR_SLOTS } from "../types";
import { SLOT_POSITIONS, LAYOUT } from "../constants";
import { EquipmentSlot } from "./EquipmentSlot";
import { useGear } from "../GearContext";

type EquipmentPanelProps = {
  className?: string;
  showHeader?: boolean;
  showCharacterInfo?: boolean;
  playerName?: string;
  playerLevel?: number;
  playerClass?: string;
};

export function EquipmentPanel({
  className,
  showHeader = true,
  showCharacterInfo = true,
  playerName = "Runner",
  playerLevel = 1,
  playerClass = "Decker",
}: EquipmentPanelProps) {
  const { state, equipItem, unequipItem } = useGear();

  // Handle equip from drag-drop
  const handleEquip = useCallback(
    async (slot: GearSlot, item: GearItem) => {
      await equipItem(slot, item);
    },
    [equipItem]
  );

  // Handle unequip
  const handleUnequip = useCallback(
    async (slot: GearSlot) => {
      await unequipItem(slot);
    },
    [unequipItem]
  );

  // Get equipped item for a slot
  const getEquipped = (slot: GearSlot): GearItem | null => {
    return state.equipped.get(slot) ?? null;
  };

  // Calculate grid positions
  const slotSize = LAYOUT.equipmentSlotSize;
  const gap = 8;

  return (
    <div className={className}>
      {/* Header */}
      {showHeader && (
        <div
          style={{
            textAlign: "center",
            marginBottom: LAYOUT.panelGap,
            padding: "0 4px",
          }}
        >
          <div
            style={{
              fontWeight: "bold",
              fontSize: "1em",
              color: "#ccc",
            }}
          >
            Equipment
          </div>
        </div>
      )}

      {/* Equipment layout */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(3, ${slotSize}px)`,
          gridTemplateRows: `repeat(7, ${slotSize + 20}px)`,
          gap,
          justifyContent: "center",
          padding: LAYOUT.panelGap,
          backgroundColor: "rgba(0, 0, 0, 0.2)",
          borderRadius: LAYOUT.borderRadius,
          border: "1px solid #333",
          position: "relative",
        }}
      >
        {/* Row 1: Head + Back */}
        <div style={{ gridColumn: 1, gridRow: 1, justifySelf: "center" }}>
          <EquipmentSlot
            slot="head"
            item={getEquipped("head")}
            onEquip={handleEquip}
            onUnequip={handleUnequip}
          />
        </div>
        <div style={{ gridColumn: 3, gridRow: 1, justifySelf: "center" }}>
          <EquipmentSlot
            slot="back"
            item={getEquipped("back")}
            onEquip={handleEquip}
            onUnequip={handleUnequip}
          />
        </div>

        {/* Row 2: Shoulders */}
        <div style={{ gridColumn: 1, gridRow: 2, justifySelf: "center" }}>
          <EquipmentSlot
            slot="shoulders"
            item={getEquipped("shoulders")}
            onEquip={handleEquip}
            onUnequip={handleUnequip}
          />
        </div>

        {/* Row 3: Chest + Hands */}
        <div style={{ gridColumn: 1, gridRow: 3, justifySelf: "center" }}>
          <EquipmentSlot
            slot="chest"
            item={getEquipped("chest")}
            onEquip={handleEquip}
            onUnequip={handleUnequip}
          />
        </div>
        <div style={{ gridColumn: 3, gridRow: 3, justifySelf: "center" }}>
          <EquipmentSlot
            slot="hands"
            item={getEquipped("hands")}
            onEquip={handleEquip}
            onUnequip={handleUnequip}
          />
        </div>

        {/* Row 4: Waist */}
        <div style={{ gridColumn: 1, gridRow: 4, justifySelf: "center" }}>
          <EquipmentSlot
            slot="waist"
            item={getEquipped("waist")}
            onEquip={handleEquip}
            onUnequip={handleUnequip}
          />
        </div>

        {/* Row 5: Legs + Feet */}
        <div style={{ gridColumn: 1, gridRow: 5, justifySelf: "center" }}>
          <EquipmentSlot
            slot="legs"
            item={getEquipped("legs")}
            onEquip={handleEquip}
            onUnequip={handleUnequip}
          />
        </div>
        <div style={{ gridColumn: 3, gridRow: 5, justifySelf: "center" }}>
          <EquipmentSlot
            slot="feet"
            item={getEquipped("feet")}
            onEquip={handleEquip}
            onUnequip={handleUnequip}
          />
        </div>

        {/* Divider line */}
        <div
          style={{
            gridColumn: "1 / 4",
            gridRow: 6,
            borderTop: "1px solid #333",
            alignSelf: "center",
            margin: "0 10px",
          }}
        />

        {/* Row 7: Main Hand + Off Hand */}
        <div style={{ gridColumn: 1, gridRow: 7, justifySelf: "center" }}>
          <EquipmentSlot
            slot="mainHand"
            item={getEquipped("mainHand")}
            onEquip={handleEquip}
            onUnequip={handleUnequip}
          />
        </div>
        <div style={{ gridColumn: 3, gridRow: 7, justifySelf: "center" }}>
          <EquipmentSlot
            slot="offHand"
            item={getEquipped("offHand")}
            onEquip={handleEquip}
            onUnequip={handleUnequip}
          />
        </div>

        {/* Center column - could hold paper doll image */}
        <div
          style={{
            gridColumn: 2,
            gridRow: "2 / 6",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: 0.3,
          }}
        >
          {/* Paper doll silhouette placeholder */}
          <div
            style={{
              width: slotSize,
              height: slotSize * 3,
              backgroundColor: "#1a1a1a",
              borderRadius: LAYOUT.borderRadius,
              border: "1px dashed #333",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "0.7em",
              color: "#444",
              textAlign: "center",
              padding: 8,
            }}
          >
            Character Preview
          </div>
        </div>
      </div>

      {/* Character info */}
      {showCharacterInfo && (
        <div
          style={{
            textAlign: "center",
            marginTop: LAYOUT.panelGap,
            padding: "8px",
            backgroundColor: "rgba(0, 0, 0, 0.2)",
            borderRadius: LAYOUT.borderRadius,
            border: "1px solid #333",
          }}
        >
          <div
            style={{
              fontWeight: "bold",
              fontSize: "1.1em",
              color: "#fff",
            }}
          >
            {playerName}
          </div>
          <div
            style={{
              fontSize: "0.85em",
              color: "#888",
              marginTop: 4,
            }}
          >
            Level {playerLevel} {playerClass}
          </div>
        </div>
      )}
    </div>
  );
}

export default EquipmentPanel;
