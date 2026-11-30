import { describe, expect, it } from 'vitest';
import {
  buildDreamTeamSnapshot,
  computeDreamSeriesMatchup,
} from './series-simulator';
import { SeasonTeamRecord } from '@/types/season';

const TEAM_2026_KT: SeasonTeamRecord = {
  rank: 1,
  finalRank: 2,
  teamCode: 'KT',
  teamName: 'KT 위즈',
  shortName: 'KT',
  gamesPlayed: 144,
  wins: 90,
  losses: 49,
  draws: 5,
  winRate: 0.647,
  gameBehind: 0,
  streak: '3승',
  lastFive: '승승패승승',
  avg: 0.285,
  ops: 0.783,
  homeRuns: 152,
  runs: 785,
  steals: 112,
  era: 4.14,
  whip: 1.35,
  strikeouts: 1095,
  saves: 38,
  errors: 92,
};

const TEAM_2026_SS: SeasonTeamRecord = {
  rank: 2,
  finalRank: 1,
  teamCode: 'SS',
  teamName: '삼성 라이온즈',
  shortName: '삼성',
  gamesPlayed: 144,
  wins: 83,
  losses: 58,
  draws: 3,
  winRate: 0.589,
  gameBehind: 8,
  streak: '2승',
  lastFive: '승패승승승',
  avg: 0.279,
  ops: 0.776,
  homeRuns: 165,
  runs: 760,
  steals: 98,
  era: 4.31,
  whip: 1.38,
  strikeouts: 1040,
  saves: 42,
  errors: 88,
};

describe('Cross-era & cross-team Postseason Series Win Probability Simulator', () => {
  it('computes exact 7-game Korean Series outcome probabilities summing to 100%', () => {
    const kt = buildDreamTeamSnapshot(2026, 'KT', TEAM_2026_KT);
    const ss = buildDreamTeamSnapshot(2026, 'SAMSUNG', TEAM_2026_SS);

    expect(kt.talent).toBeGreaterThan(ss.talent);

    const res = computeDreamSeriesMatchup(kt, ss, 'KS_7');
    expect(res.outcomes).toHaveLength(8); // 4-0, 4-1, 4-2, 4-3 for A and B
    expect(res.higherSeedSide).toBe('A');

    const totalOutcomeProb = res.outcomes.reduce((s, o) => s + o.probability, 0);
    expect(totalOutcomeProb).toBeCloseTo(100, 1);
    expect(res.seriesWinProbA + res.seriesWinProbB).toBeCloseTo(100, 1);
    expect(res.seriesWinProbA).toBeGreaterThan(50);
    expect(res.expectedGames).toBeGreaterThanOrEqual(4);
    expect(res.expectedGames).toBeLessThanOrEqual(7);
  });

  it('computes exact 5-game Playoff and 2-game Wildcard probabilities accurately', () => {
    const kt = buildDreamTeamSnapshot(2026, 'KT', TEAM_2026_KT);
    const ss = buildDreamTeamSnapshot(2026, 'SAMSUNG', TEAM_2026_SS);

    const po = computeDreamSeriesMatchup(kt, ss, 'PO_5');
    expect(po.outcomes).toHaveLength(6); // 3-0, 3-1, 3-2 for A and B
    expect(po.outcomes.reduce((s, o) => s + o.probability, 0)).toBeCloseTo(100, 1);

    const wc = computeDreamSeriesMatchup(kt, ss, 'WC_2');
    expect(wc.outcomes).toHaveLength(3);
    expect(wc.outcomes.reduce((s, o) => s + o.probability, 0)).toBeCloseTo(100, 1);
    // With 1-win advantage + home advantage, higher seed should have > 75% advancement odds
    expect(wc.seriesWinProbA).toBeGreaterThan(75);
  });
});
