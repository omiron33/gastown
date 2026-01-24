// src/app/combat/cardCombat/CardCombatHUD.tsx
// Combat HUD overlay for Card Hunter-style card combat

import { useCallback, useMemo } from "react";
import type { CardCombatState, CardPlay, PendingAttack } from "./types";
import type { Card, CardInstance } from "../../cards/types";
import { HandDisplay } from "../../cards/ui/HandDisplay";
import { CardComponent } from "../../cards/ui/CardComponent";
import { CARD_TYPE_INFO } from "../../cards/types";

// ============================================================================
// Types
// ============================================================================

export type CardCombatHUDProps = {
  /** Current combat state */
  combatState: CardCombatState;

  /** Card registry for looking up card definitions */
  cardRegistry: Map<string, Card>;

  /** Currently selected card instance ID */
  selectedCardId: string | null;

  /** Card instance being previewed (hovered) */
  previewedCardId: string | null;

  /** Whether the player can play cards */
  canPlay: boolean;

  /** Whether the player can pass */
  canPass: boolean;

  /** Block cards available for the pending attack */
  blockableCards: Array<{ instance: CardInstance; card: Card }>;

  /** Handlers */
  onCardSelect: (instanceId: string) => void;
  onCardHover: (instanceId: string) => void;
  onCardHoverEnd: () => void;
  onPass: () => void;
  onBlock: (cardInstanceId: string | null) => void;
};

// ============================================================================
// Main Component
// ============================================================================

export function CardCombatHUD({
  combatState,
  cardRegistry,
  selectedCardId,
  previewedCardId,
  canPlay,
  canPass,
  blockableCards,
  onCardSelect,
  onCardHover,
  onCardHoverEnd,
  onPass,
  onBlock,
}: CardCombatHUDProps) {
  const isPlayerTurn = combatState.currentTurn === "player";
  const isAwaitingBlock = combatState.awaitingBlockResponse;

  // Build hand with card definitions
  const handWithCards = useMemo(() => {
    return combatState.playerDeck.hand
      .map((instance) => {
        const card = cardRegistry.get(instance.cardId);
        if (!card) return null;
        return { instance, card };
      })
      .filter(Boolean) as Array<{ instance: CardInstance; card: Card }>;
  }, [combatState.playerDeck.hand, cardRegistry]);

  // Get recent card plays for the log
  const recentPlays = useMemo(() => {
    return combatState.cardPlayHistory.slice(-6);
  }, [combatState.cardPlayHistory]);

  return (
    <div className="card-combat-hud">
      {/* Top bar - Turn and round info */}
      <div className="card-combat-hud__top">
        <TurnIndicator
          currentTurn={combatState.currentTurn}
          roundNumber={combatState.roundNumber}
          passState={combatState.passState}
        />

        <RoundInfo
          roundNumber={combatState.roundNumber}
          cardsPlayed={combatState.cardPlayHistory.length}
        />

        <ObjectiveDisplay
          objectiveType={combatState.objectiveType}
          progress={combatState.objectiveProgress}
          target={combatState.objectiveTarget}
        />
      </div>

      {/* Left side - Player info */}
      <div className="card-combat-hud__left">
        <UnitStatusPanel
          unit={combatState.playerUnit}
          deckSize={combatState.playerDeck.drawPile.length}
          discardSize={combatState.playerDeck.discardPile.length}
          isPlayer
        />
      </div>

      {/* Right side - Enemy info */}
      <div className="card-combat-hud__right">
        {combatState.enemyUnits
          .filter((e) => e.isAlive)
          .slice(0, 3)
          .map((enemy) => {
            const enemyDeck = combatState.enemyDecks.get(enemy.id);
            return (
              <UnitStatusPanel
                key={enemy.id}
                unit={enemy}
                deckSize={enemyDeck?.drawPile.length ?? 0}
                discardSize={enemyDeck?.discardPile.length ?? 0}
                isActive={
                  combatState.currentTurn === "enemy" &&
                  combatState.enemyUnits[combatState.activeEnemyIndex]?.id === enemy.id
                }
              />
            );
          })}
      </div>

      {/* Card play log */}
      <div className="card-combat-hud__log">
        <CardPlayLog plays={recentPlays} cardRegistry={cardRegistry} />
      </div>

      {/* Bottom - Hand and actions */}
      <div className="card-combat-hud__bottom">
        {/* Pass button */}
        {isPlayerTurn && !isAwaitingBlock && (
          <button
            className="card-combat-hud__pass-btn"
            onClick={onPass}
            disabled={!canPass}
          >
            PASS
          </button>
        )}

        {/* Hand display */}
        <HandDisplay
          hand={handWithCards}
          selectedCardId={selectedCardId}
          previewedCardId={previewedCardId}
          canPlay={canPlay && isPlayerTurn && !isAwaitingBlock}
          onCardClick={onCardSelect}
          onCardHover={onCardHover}
          onCardHoverEnd={onCardHoverEnd}
        />
      </div>

      {/* Block prompt overlay */}
      {isAwaitingBlock && combatState.pendingAttack && (
        <BlockPrompt
          pendingAttack={combatState.pendingAttack}
          blockableCards={blockableCards}
          onBlock={onBlock}
          onSkip={() => onBlock(null)}
        />
      )}

      {/* Enemy turn overlay */}
      {!isPlayerTurn && !isAwaitingBlock && (
        <div className="card-combat-hud__waiting">
          <div className="waiting-text">ENEMY TURN</div>
          <div className="waiting-dots">
            <span className="dot" />
            <span className="dot" />
            <span className="dot" />
          </div>
        </div>
      )}

      <style>{cardCombatHUDStyles}</style>
    </div>
  );
}

// ============================================================================
// Sub-Components
// ============================================================================

/** Turn indicator showing whose turn it is */
function TurnIndicator({
  currentTurn,
  roundNumber,
  passState,
}: {
  currentTurn: "player" | "enemy";
  roundNumber: number;
  passState: { playerPassed: boolean; enemyPassed: boolean };
}) {
  const isPlayer = currentTurn === "player";

  return (
    <div className={`turn-indicator turn-indicator--${currentTurn}`}>
      <div className="turn-indicator__label">
        {isPlayer ? "YOUR TURN" : "ENEMY TURN"}
      </div>
      <div className="turn-indicator__pass-state">
        <span className={passState.playerPassed ? "passed" : ""}>
          YOU {passState.playerPassed && "✓"}
        </span>
        <span className={passState.enemyPassed ? "passed" : ""}>
          ENEMY {passState.enemyPassed && "✓"}
        </span>
      </div>
    </div>
  );
}

/** Round info display */
function RoundInfo({
  roundNumber,
  cardsPlayed,
}: {
  roundNumber: number;
  cardsPlayed: number;
}) {
  return (
    <div className="round-info">
      <div className="round-info__round">
        <span className="round-info__label">ROUND</span>
        <span className="round-info__value">{roundNumber}</span>
      </div>
      <div className="round-info__cards">
        <span className="round-info__label">CARDS PLAYED</span>
        <span className="round-info__value">{cardsPlayed}</span>
      </div>
    </div>
  );
}

/** Unit status panel */
function UnitStatusPanel({
  unit,
  deckSize,
  discardSize,
  isPlayer = false,
  isActive = false,
}: {
  unit: CardCombatState["playerUnit"];
  deckSize: number;
  discardSize: number;
  isPlayer?: boolean;
  isActive?: boolean;
}) {
  const hpPercent = (unit.currentHP / unit.maxHP) * 100;
  const hpColor =
    hpPercent > 60 ? "#00ff88" : hpPercent > 30 ? "#ffaa00" : "#ff3333";

  return (
    <div className={`unit-status ${isPlayer ? "unit-status--player" : ""} ${isActive ? "unit-status--active" : ""}`}>
      <div className="unit-status__name">{unit.name}</div>

      <div className="unit-status__hp">
        <div className="unit-status__hp-bar">
          <div
            className="unit-status__hp-fill"
            style={{ width: `${hpPercent}%`, backgroundColor: hpColor }}
          />
        </div>
        <div className="unit-status__hp-text">
          {unit.currentHP}/{unit.maxHP}
        </div>
      </div>

      {unit.armor > 0 && (
        <div className="unit-status__armor">
          <span className="armor-icon">🛡</span> {unit.armor}
        </div>
      )}

      <div className="unit-status__deck">
        <span>📚 {deckSize}</span>
        <span>♻️ {discardSize}</span>
      </div>
    </div>
  );
}

/** Objective display */
function ObjectiveDisplay({
  objectiveType,
  progress,
  target,
}: {
  objectiveType: string;
  progress: number;
  target: number;
}) {
  const labels: Record<string, string> = {
    defeat: "DEFEAT ALL ENEMIES",
    survive: "SURVIVE",
    escape: "REACH EXTRACTION",
    protect: "PROTECT TARGET",
    capture: "CAPTURE OBJECTIVE",
  };

  const label = labels[objectiveType] || objectiveType.toUpperCase();
  const percent = Math.min((progress / target) * 100, 100);

  return (
    <div className="objective-display">
      <div className="objective-display__label">OBJECTIVE</div>
      <div className="objective-display__name">{label}</div>
      <div className="objective-display__bar">
        <div
          className="objective-display__fill"
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="objective-display__text">
        {progress}/{target}
      </div>
    </div>
  );
}

/** Card play log */
function CardPlayLog({
  plays,
  cardRegistry,
}: {
  plays: CardPlay[];
  cardRegistry: Map<string, Card>;
}) {
  if (plays.length === 0) return null;

  return (
    <div className="card-play-log">
      <div className="card-play-log__header">CARD LOG</div>
      <div className="card-play-log__entries">
        {plays.map((play, i) => {
          const card = cardRegistry.get(play.card.id) ?? play.card;
          const typeInfo = CARD_TYPE_INFO[card.type];
          return (
            <div
              key={`${play.cardInstanceId}-${play.timestamp}`}
              className={`card-play-log__entry card-play-log__entry--${play.playedBy}`}
            >
              <span className="entry-turn">{play.playedBy === "player" ? "▶" : "◀"}</span>
              <span
                className="entry-card"
                style={{ color: typeInfo.color }}
              >
                {card.name}
              </span>
              <span className="entry-value">{card.value}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Block prompt overlay */
function BlockPrompt({
  pendingAttack,
  blockableCards,
  onBlock,
  onSkip,
}: {
  pendingAttack: PendingAttack;
  blockableCards: Array<{ instance: CardInstance; card: Card }>;
  onBlock: (cardInstanceId: string | null) => void;
  onSkip: () => void;
}) {
  const hasBlockCards = blockableCards.length > 0;

  return (
    <div className="block-prompt-overlay">
      <div className="block-prompt">
        <div className="block-prompt__header">INCOMING ATTACK!</div>
        <div className="block-prompt__damage">
          <span className="damage-value">{pendingAttack.baseDamage}</span>
          <span className="damage-label">damage incoming</span>
        </div>

        {hasBlockCards ? (
          <>
            <div className="block-prompt__instruction">
              Choose a DEFLECT card to block:
            </div>
            <div className="block-prompt__cards">
              {blockableCards.map((entry) => (
                <div
                  key={entry.instance.instanceId}
                  className="block-prompt__card"
                  onClick={() => onBlock(entry.instance.instanceId)}
                >
                  <CardComponent
                    card={entry.card}
                    instanceId={entry.instance.instanceId}
                    size="small"
                    isPlayable
                  />
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="block-prompt__no-blocks">
            No DEFLECT cards available
          </div>
        )}

        <button className="block-prompt__skip-btn" onClick={onSkip}>
          {hasBlockCards ? "DON'T BLOCK" : "TAKE DAMAGE"}
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// Styles
// ============================================================================

const cardCombatHUDStyles = `
  .card-combat-hud {
    position: absolute;
    inset: 0;
    pointer-events: none;
    font-family: 'JetBrains Mono', 'Courier New', monospace;
  }

  .card-combat-hud > * {
    pointer-events: auto;
  }

  /* Top bar */
  .card-combat-hud__top {
    position: absolute;
    top: 16px;
    left: 16px;
    right: 16px;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
  }

  /* Turn indicator */
  .turn-indicator {
    background: rgba(0, 0, 0, 0.9);
    border: 2px solid;
    border-radius: 6px;
    padding: 12px 20px;
    min-width: 160px;
  }

  .turn-indicator--player {
    border-color: #00ffff;
  }

  .turn-indicator--enemy {
    border-color: #ff3333;
  }

  .turn-indicator__label {
    font-size: 16px;
    font-weight: 700;
    margin-bottom: 8px;
  }

  .turn-indicator--player .turn-indicator__label {
    color: #00ffff;
    text-shadow: 0 0 10px #00ffff80;
  }

  .turn-indicator--enemy .turn-indicator__label {
    color: #ff3333;
    text-shadow: 0 0 10px #ff333380;
  }

  .turn-indicator__pass-state {
    display: flex;
    gap: 16px;
    font-size: 10px;
    color: #666;
  }

  .turn-indicator__pass-state .passed {
    color: #888;
    text-decoration: line-through;
  }

  /* Round info */
  .round-info {
    background: rgba(0, 0, 0, 0.85);
    border: 1px solid #333;
    border-radius: 4px;
    padding: 8px 16px;
    display: flex;
    gap: 24px;
  }

  .round-info__round,
  .round-info__cards {
    text-align: center;
  }

  .round-info__label {
    display: block;
    font-size: 9px;
    color: #666;
    margin-bottom: 2px;
  }

  .round-info__value {
    display: block;
    font-size: 18px;
    font-weight: 700;
    color: #fff;
  }

  /* Objective display */
  .objective-display {
    background: rgba(0, 0, 0, 0.85);
    border: 1px solid #333;
    border-radius: 4px;
    padding: 8px 16px;
    min-width: 180px;
  }

  .objective-display__label {
    font-size: 9px;
    color: #666;
  }

  .objective-display__name {
    font-size: 11px;
    font-weight: 600;
    color: #ffd700;
    margin-bottom: 6px;
  }

  .objective-display__bar {
    height: 6px;
    background: #222;
    border-radius: 3px;
    overflow: hidden;
    margin-bottom: 4px;
  }

  .objective-display__fill {
    height: 100%;
    background: linear-gradient(90deg, #ffd700, #ffaa00);
    transition: width 0.3s ease;
  }

  .objective-display__text {
    font-size: 10px;
    color: #888;
    text-align: right;
  }

  /* Left panel (player) */
  .card-combat-hud__left {
    position: absolute;
    left: 16px;
    top: 100px;
  }

  /* Right panel (enemies) */
  .card-combat-hud__right {
    position: absolute;
    right: 16px;
    top: 100px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  /* Unit status */
  .unit-status {
    background: rgba(0, 0, 0, 0.9);
    border: 1px solid #333;
    border-radius: 4px;
    padding: 10px 14px;
    min-width: 160px;
  }

  .unit-status--player {
    border-color: #00ffff;
  }

  .unit-status--active {
    border-color: #ff6600;
    box-shadow: 0 0 12px #ff660040;
  }

  .unit-status__name {
    font-size: 12px;
    font-weight: 600;
    color: #fff;
    margin-bottom: 6px;
  }

  .unit-status--player .unit-status__name {
    color: #00ffff;
  }

  .unit-status__hp {
    margin-bottom: 6px;
  }

  .unit-status__hp-bar {
    height: 8px;
    background: #1a1a1a;
    border-radius: 4px;
    overflow: hidden;
    margin-bottom: 2px;
  }

  .unit-status__hp-fill {
    height: 100%;
    transition: width 0.3s ease;
  }

  .unit-status__hp-text {
    font-size: 10px;
    color: #888;
    text-align: right;
  }

  .unit-status__armor {
    font-size: 10px;
    color: #8888ff;
    margin-bottom: 4px;
  }

  .unit-status__deck {
    display: flex;
    gap: 12px;
    font-size: 10px;
    color: #666;
  }

  /* Card play log */
  .card-combat-hud__log {
    position: absolute;
    right: 16px;
    bottom: 200px;
  }

  .card-play-log {
    background: rgba(0, 0, 0, 0.85);
    border: 1px solid #333;
    border-radius: 4px;
    padding: 8px 12px;
    min-width: 180px;
    max-height: 200px;
    overflow-y: auto;
  }

  .card-play-log__header {
    font-size: 9px;
    color: #666;
    margin-bottom: 8px;
    border-bottom: 1px solid #333;
    padding-bottom: 4px;
  }

  .card-play-log__entries {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .card-play-log__entry {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 10px;
  }

  .card-play-log__entry--player .entry-turn {
    color: #00ffff;
  }

  .card-play-log__entry--enemy .entry-turn {
    color: #ff3333;
  }

  .entry-card {
    flex: 1;
    font-weight: 500;
  }

  .entry-value {
    color: #888;
    font-weight: 700;
  }

  /* Bottom panel */
  .card-combat-hud__bottom {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    display: flex;
    justify-content: center;
    align-items: flex-end;
    padding: 16px;
  }

  .card-combat-hud__pass-btn {
    position: absolute;
    left: 16px;
    bottom: 60px;
    background: rgba(0, 0, 0, 0.9);
    border: 2px solid #888;
    border-radius: 4px;
    color: #888;
    font-family: inherit;
    font-size: 14px;
    font-weight: 600;
    padding: 12px 32px;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .card-combat-hud__pass-btn:hover:not(:disabled) {
    border-color: #ffaa00;
    color: #ffaa00;
  }

  .card-combat-hud__pass-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  /* Waiting overlay */
  .card-combat-hud__waiting {
    position: absolute;
    left: 50%;
    bottom: 220px;
    transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.95);
    border: 2px solid #ff3333;
    border-radius: 8px;
    padding: 20px 40px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
  }

  .waiting-text {
    font-size: 18px;
    font-weight: 700;
    color: #ff3333;
    text-shadow: 0 0 10px #ff333380;
  }

  .waiting-dots {
    display: flex;
    gap: 8px;
  }

  .waiting-dots .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #ff3333;
    animation: dotPulse 1.2s infinite;
  }

  .waiting-dots .dot:nth-child(2) {
    animation-delay: 0.2s;
  }

  .waiting-dots .dot:nth-child(3) {
    animation-delay: 0.4s;
  }

  @keyframes dotPulse {
    0%, 80%, 100% {
      opacity: 0.3;
      transform: scale(0.8);
    }
    40% {
      opacity: 1;
      transform: scale(1);
    }
  }

  /* Block prompt */
  .block-prompt-overlay {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.8);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
  }

  .block-prompt {
    background: linear-gradient(180deg, #1a0a0a 0%, #0a0a1a 100%);
    border: 2px solid #ff6600;
    border-radius: 12px;
    padding: 24px 32px;
    max-width: 500px;
    text-align: center;
    box-shadow: 0 0 30px #ff660040;
  }

  .block-prompt__header {
    font-size: 20px;
    font-weight: 700;
    color: #ff6600;
    text-shadow: 0 0 10px #ff660080;
    margin-bottom: 16px;
    animation: pulse 1s infinite;
  }

  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.7; }
  }

  .block-prompt__damage {
    margin-bottom: 20px;
  }

  .damage-value {
    font-size: 48px;
    font-weight: 700;
    color: #ff3333;
    text-shadow: 0 0 20px #ff333380;
  }

  .damage-label {
    display: block;
    font-size: 12px;
    color: #888;
    margin-top: 4px;
  }

  .block-prompt__instruction {
    font-size: 12px;
    color: #888;
    margin-bottom: 16px;
  }

  .block-prompt__cards {
    display: flex;
    justify-content: center;
    gap: 12px;
    margin-bottom: 20px;
  }

  .block-prompt__card {
    cursor: pointer;
    transition: transform 0.15s ease;
  }

  .block-prompt__card:hover {
    transform: scale(1.08) translateY(-4px);
  }

  .block-prompt__no-blocks {
    font-size: 14px;
    color: #666;
    margin-bottom: 20px;
    padding: 20px;
    border: 1px dashed #333;
    border-radius: 8px;
  }

  .block-prompt__skip-btn {
    background: transparent;
    border: 2px solid #666;
    border-radius: 4px;
    color: #666;
    font-family: inherit;
    font-size: 12px;
    font-weight: 600;
    padding: 10px 24px;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .block-prompt__skip-btn:hover {
    border-color: #ff3333;
    color: #ff3333;
  }
`;

export default CardCombatHUD;
