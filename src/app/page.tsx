'use client';

import { useCallback, useEffect, useReducer, useState } from 'react';
import type { ArenaStatsSummary } from '@/db/repository';
import { buildDataStructureHunt, buildRandomGauntlet, DATA_STRUCTURE_META } from '@/domain/monsters';
import { createInitialState, reduceGame } from '@/domain/reducer';
import type { DataStructureType, GameEvent, Monster } from '@/domain/types';
import { BattleArena } from '@/ui/BattleArena';
import { RunSummary } from '@/ui/RunSummary';
import { TitleScreen } from '@/ui/TitleScreen';

export default function HomePage() {
  const [state, dispatch] = useReducer(reduceGame, undefined, createInitialState);
  const [stats, setStats] = useState<ArenaStatsSummary | null>(null);
  const [damageOnFailedRun, setDamageOnFailedRun] = useState(true);

  const loadStats = useCallback(() => {
    fetch('/api/stats')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ArenaStatsSummary | null) => {
        if (data) setStats(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleDispatch = useCallback((event: GameEvent) => {
    if (event.type === 'TOGGLE_FAIL_DAMAGE') {
      setDamageOnFailedRun((prev) => !prev);
    }
    dispatch(event);
  }, []);

  const startRandomGauntlet = () => {
    dispatch({
      type: 'START_RUN',
      mode: 'random-gauntlet',
      modeLabel: 'Random 4-Boss Gauntlet',
      queue: buildRandomGauntlet(4),
      damageOnFailedRun,
    });
  };

  const startDataStructureHunt = (ds: DataStructureType) => {
    dispatch({
      type: 'START_RUN',
      mode: 'ds-hunt',
      modeLabel: `${DATA_STRUCTURE_META[ds].shortLabel} Hunt`,
      queue: buildDataStructureHunt(ds),
      damageOnFailedRun,
    });
  };

  const startDuel = (monster: Monster) => {
    dispatch({
      type: 'START_RUN',
      mode: 'duel',
      modeLabel: `Duel: ${monster.name}`,
      queue: [monster],
      damageOnFailedRun,
    });
  };

  if (state.phase === 'title') {
    return (
      <TitleScreen
        stats={stats}
        damageOnFailedRun={damageOnFailedRun}
        onToggleDamageOnFailedRun={() => setDamageOnFailedRun((prev) => !prev)}
        onStartRandomGauntlet={startRandomGauntlet}
        onStartDataStructureHunt={startDataStructureHunt}
        onStartDuel={startDuel}
      />
    );
  }

  if (state.phase === 'finished') {
    return (
      <RunSummary
        outcome={state.outcome}
        run={state.run}
        onPlayAgain={startRandomGauntlet}
        onReturnTitle={() => dispatch({ type: 'RETURN_TO_TITLE' })}
        onSaved={loadStats}
      />
    );
  }

  return (
    <BattleArena run={state.run} encounter={state.encounter} dispatch={handleDispatch} />
  );
}
