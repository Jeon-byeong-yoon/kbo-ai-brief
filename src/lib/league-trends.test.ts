import { describe, expect, it } from 'vitest';
import {
  aggregateSeasonTrend,
  buildLeagueTrendsReport,
  classifyLeagueEnvironment,
  RawSeasonTeamRow,
} from './league-trends';

function makeSeasonRows(opts: {
  teamCount: number;
  gamesPerTeam: number;
  runsPerTeam: number;
  hrPerTeam: number;
  sbPerTeam: number;
  kPerTeam: number;
  avg: number;
  ops: number;
  era: number;
  whip: number;
  topWra: number;
  bottomWra: number;
}): RawSeasonTeamRow[] {
  return Array.from({ length: opts.teamCount }, (_, i) => ({
    teamId: `T${i}`,
    teamShortName: `팀${i + 1}`,
    gameCount: opts.gamesPerTeam,
    wra:
      i === 0
        ? opts.topWra
        : i === opts.teamCount - 1
          ? opts.bottomWra
          : 0.5,
    offenseHra: opts.avg,
    offenseOps: opts.ops,
    offenseRun: opts.runsPerTeam,
    offenseHr: opts.hrPerTeam,
    offenseSb: opts.sbPerTeam,
    defenseEra: opts.era,
    defenseWhip: opts.whip,
    defenseKk: opts.kPerTeam,
  }));
}

describe('KBO 2008-2026 League Era Trends & Inflection Analysis', () => {
  it('classifies extreme hitter-friendly, dead-ball pitcher-friendly, and balanced environments accurately', () => {
    expect(classifyLeagueEnvironment(11.1, 0.802, 5.17)).toBe('극심한 타고투저');
    expect(classifyLeagueEnvironment(10.14, 0.75, 4.66)).toBe('타고투저');
    expect(classifyLeagueEnvironment(9.46, 0.727, 4.31)).toBe('투타 균형');
    expect(classifyLeagueEnvironment(8.23, 0.698, 3.82)).toBe('투고타저');
  });

  it('aggregates per-game combined league metrics and parity spread accurately', () => {
    // 10 teams x 144 games = 720 league games. Total runs = 7300 -> 10.14 R/G
    const rows2026 = makeSeasonRows({
      teamCount: 10,
      gamesPerTeam: 144,
      runsPerTeam: 730,
      hrPerTeam: 137,
      sbPerTeam: 91,
      kPerTeam: 1105,
      avg: 0.268,
      ops: 0.75,
      era: 4.66,
      whip: 1.41,
      topWra: 0.647,
      bottomWra: 0.357,
    });

    const trend = aggregateSeasonTrend(2026, rows2026)!;
    expect(trend.year).toBe(2026);
    expect(trend.leagueGames).toBe(720);
    expect(trend.runsPerGame).toBeCloseTo(10.14, 2);
    expect(trend.hrPerGame).toBeCloseTo(1.9, 2);
    expect(trend.strikeoutsPerGame).toBeCloseTo(15.35, 2);
    expect(trend.paritySpread).toBeCloseTo(0.29, 3);
    expect(trend.environment).toBe('타고투저');
  });

  it('computes 4 historical era summaries and identifies scoring/HR/strikeout extremes', () => {
    const s2012 = aggregateSeasonTrend(
      2012,
      makeSeasonRows({
        teamCount: 8,
        gamesPerTeam: 133,
        runsPerTeam: 547,
        hrPerTeam: 77,
        sbPerTeam: 128,
        kPerTeam: 834,
        avg: 0.258,
        ops: 0.698,
        era: 3.82,
        whip: 1.31,
        topWra: 0.611,
        bottomWra: 0.409,
      }),
    )!;
    const s2018 = aggregateSeasonTrend(
      2018,
      makeSeasonRows({
        teamCount: 10,
        gamesPerTeam: 144,
        runsPerTeam: 799,
        hrPerTeam: 176,
        sbPerTeam: 93,
        kPerTeam: 1068,
        avg: 0.286,
        ops: 0.802,
        era: 5.17,
        whip: 1.5,
        topWra: 0.646,
        bottomWra: 0.333,
      }),
    )!;
    const s2019 = aggregateSeasonTrend(
      2019,
      makeSeasonRows({
        teamCount: 10,
        gamesPerTeam: 144,
        runsPerTeam: 654,
        hrPerTeam: 101,
        sbPerTeam: 99,
        kPerTeam: 960,
        avg: 0.267,
        ops: 0.721,
        era: 4.17,
        whip: 1.37,
        topWra: 0.615,
        bottomWra: 0.34,
      }),
    )!;
    const s2026 = aggregateSeasonTrend(
      2026,
      makeSeasonRows({
        teamCount: 10,
        gamesPerTeam: 144,
        runsPerTeam: 730,
        hrPerTeam: 137,
        sbPerTeam: 91,
        kPerTeam: 1105,
        avg: 0.268,
        ops: 0.75,
        era: 4.66,
        whip: 1.41,
        topWra: 0.647,
        bottomWra: 0.357,
      }),
    )!;

    const report = buildLeagueTrendsReport([s2026, s2012, s2019, s2018])!;
    expect(report.seasons.map((s) => s.year)).toEqual([2012, 2018, 2019, 2026]);
    expect(report.eras).toHaveLength(4);
    expect(report.extremes.highestScoring.year).toBe(2018);
    expect(report.extremes.lowestScoring.year).toBe(2012);
    expect(report.extremes.highestHr.year).toBe(2018);
    expect(report.extremes.highestStrikeout.year).toBe(2026);
    expect(report.extremes.tightestParity.year).toBe(2012);
  });
});
