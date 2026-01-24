export type Combatant = {
  id: string;
  name: string;
  hp: number;
  attack: number;
  defense: number;
};

export type CombatState = {
  round: number;
  log: string[];
  player: Combatant;
  enemy: Combatant;
};

export const createCombatState = (
  player: Combatant,
  enemy: Combatant
): CombatState => ({
  round: 1,
  log: [],
  player,
  enemy,
});

export const runCombatRound = (state: CombatState): CombatState => {
  const damageToEnemy = Math.max(0, state.player.attack - state.enemy.defense);
  const damageToPlayer = Math.max(0, state.enemy.attack - state.player.defense);

  const nextEnemy = {
    ...state.enemy,
    hp: Math.max(0, state.enemy.hp - damageToEnemy),
  };

  const nextPlayer = {
    ...state.player,
    hp: Math.max(0, state.player.hp - damageToPlayer),
  };

  return {
    round: state.round + 1,
    player: nextPlayer,
    enemy: nextEnemy,
    log: [
      ...state.log,
      `Round ${state.round}: ${state.player.name} hits ${state.enemy.name} for ${damageToEnemy}.`,
      `Round ${state.round}: ${state.enemy.name} hits ${state.player.name} for ${damageToPlayer}.`,
    ],
  };
};
