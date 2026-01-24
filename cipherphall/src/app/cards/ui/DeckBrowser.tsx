// src/app/cards/ui/DeckBrowser.tsx
// Full deck browser - view and manage deck outside combat

import { useCallback, useState, useMemo } from "react";
import type { Card, CardType } from "../types";
import { CARD_TYPES, CARD_TYPE_INFO, CARD_RARITY_INFO } from "../types";
import { CardComponent } from "./CardComponent";
import { getAllCards, getCardsByType } from "../cardRegistry";
import { getDeckSummary } from "../deckBuilder";

// ============================================================================
// Types
// ============================================================================

export type DeckBrowserProps = {
  /** Card IDs in the deck */
  deckCardIds: string[];

  /** Whether deck is editable */
  isEditable?: boolean;

  /** Called when deck is modified */
  onDeckChange?: (newCardIds: string[]) => void;

  /** Called when browser is closed */
  onClose?: () => void;
};

// ============================================================================
// Component
// ============================================================================

export function DeckBrowser({
  deckCardIds,
  isEditable = false,
  onDeckChange,
  onClose,
}: DeckBrowserProps) {
  const [selectedType, setSelectedType] = useState<CardType | "all">("all");
  const [previewCard, setPreviewCard] = useState<Card | null>(null);

  // Get deck summary
  const deckSummary = useMemo(() => getDeckSummary(deckCardIds), [deckCardIds]);

  // Get cards to display based on filter
  const displayCards = useMemo(() => {
    if (selectedType === "all") {
      return getAllCards();
    }
    return getCardsByType(selectedType);
  }, [selectedType]);

  // Count cards in deck by ID
  const deckCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const id of deckCardIds) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return counts;
  }, [deckCardIds]);

  // Handlers
  const handleCardClick = useCallback(
    (card: Card) => {
      if (!isEditable || !onDeckChange) return;

      const currentCount = deckCounts.get(card.id) ?? 0;
      if (currentCount > 0) {
        // Remove one copy
        const idx = deckCardIds.indexOf(card.id);
        if (idx !== -1) {
          const newIds = [...deckCardIds];
          newIds.splice(idx, 1);
          onDeckChange(newIds);
        }
      } else {
        // Add one copy (if under limit)
        if (currentCount < 3) {
          onDeckChange([...deckCardIds, card.id]);
        }
      }
    },
    [isEditable, onDeckChange, deckCardIds, deckCounts]
  );

  return (
    <div
      className="deck-browser"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.9)",
        display: "flex",
        flexDirection: "column",
        fontFamily: "'JetBrains Mono', monospace",
        color: "#fff",
        zIndex: 2000,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "16px 24px",
          borderBottom: "1px solid rgba(255,255,255,0.1)",
          backgroundColor: "rgba(0, 0, 0, 0.5)",
        }}
      >
        <h2 style={{ margin: 0, fontSize: 18 }}>Deck Browser</h2>

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {/* Deck stats */}
          <span style={{ color: "#888", fontSize: 13 }}>
            {deckCardIds.length} cards
          </span>

          {/* Type summary */}
          {Object.entries(deckSummary).map(([type, data]) => (
            <span
              key={type}
              style={{
                color: CARD_TYPE_INFO[type as CardType]?.color ?? "#888",
                fontSize: 12,
              }}
            >
              {CARD_TYPE_INFO[type as CardType]?.displayName}: {data.count}
            </span>
          ))}

          {/* Close button */}
          {onClose && (
            <button
              onClick={onClose}
              style={{
                backgroundColor: "transparent",
                border: "1px solid rgba(255,255,255,0.3)",
                color: "#fff",
                padding: "6px 16px",
                borderRadius: 4,
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              Close
            </button>
          )}
        </div>
      </div>

      {/* Filter tabs */}
      <div
        style={{
          display: "flex",
          gap: 8,
          padding: "12px 24px",
          borderBottom: "1px solid rgba(255,255,255,0.05)",
          backgroundColor: "rgba(0, 0, 0, 0.3)",
        }}
      >
        <FilterTab
          label="All"
          isActive={selectedType === "all"}
          onClick={() => setSelectedType("all")}
        />
        {CARD_TYPES.map((type) => (
          <FilterTab
            key={type}
            label={CARD_TYPE_INFO[type].displayName}
            color={CARD_TYPE_INFO[type].color}
            isActive={selectedType === type}
            onClick={() => setSelectedType(type)}
            count={deckSummary[type]?.count}
          />
        ))}
      </div>

      {/* Card grid */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: 24,
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
            gap: 16,
            maxWidth: 1400,
            margin: "0 auto",
          }}
        >
          {displayCards.map((card) => {
            const count = deckCounts.get(card.id) ?? 0;
            const inDeck = count > 0;

            return (
              <div
                key={card.id}
                style={{
                  position: "relative",
                }}
              >
                <CardComponent
                  card={card}
                  size="medium"
                  isSelected={inDeck}
                  onClick={() => handleCardClick(card)}
                  onMouseEnter={() => setPreviewCard(card)}
                  onMouseLeave={() => setPreviewCard(null)}
                />

                {/* Count badge */}
                {inDeck && (
                  <div
                    style={{
                      position: "absolute",
                      top: -8,
                      right: -8,
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      backgroundColor: "#00ffff",
                      color: "#000",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 700,
                      fontSize: 12,
                      boxShadow: "0 0 8px rgba(0, 255, 255, 0.5)",
                    }}
                  >
                    {count}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Card preview panel */}
      {previewCard && (
        <div
          style={{
            position: "fixed",
            right: 24,
            top: "50%",
            transform: "translateY(-50%)",
            zIndex: 2001,
          }}
        >
          <CardComponent card={previewCard} size="large" />
        </div>
      )}
    </div>
  );
}

// ============================================================================
// Filter Tab Component
// ============================================================================

type FilterTabProps = {
  label: string;
  color?: string;
  isActive: boolean;
  onClick: () => void;
  count?: number;
};

function FilterTab({
  label,
  color = "#888",
  isActive,
  onClick,
  count,
}: FilterTabProps) {
  return (
    <button
      onClick={onClick}
      style={{
        backgroundColor: isActive ? `${color}20` : "transparent",
        border: `1px solid ${isActive ? color : "rgba(255,255,255,0.2)"}`,
        color: isActive ? color : "#888",
        padding: "6px 12px",
        borderRadius: 4,
        cursor: "pointer",
        fontSize: 11,
        textTransform: "uppercase",
        fontWeight: isActive ? 600 : 400,
        display: "flex",
        alignItems: "center",
        gap: 6,
        transition: "all 0.15s ease",
      }}
    >
      {label}
      {count !== undefined && count > 0 && (
        <span
          style={{
            backgroundColor: color,
            color: "#000",
            padding: "1px 5px",
            borderRadius: 3,
            fontSize: 9,
            fontWeight: 700,
          }}
        >
          {count}
        </span>
      )}
    </button>
  );
}

export default DeckBrowser;
