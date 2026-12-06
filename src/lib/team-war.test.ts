import { describe, it, expect } from 'vitest';
import { buildAllTeamSeasonWars, buildTeamWarReport } from './team-war';

describe('KBO 팀별 연도별 WAR & 역대 팀 시즌 WAR 종합 순위 (2017~2026)', () => {
  it('aggregates all 100 team-seasons (2017-2026) with exact batter + pitcher = total WAR and ranks', () => {
    const all = buildAllTeamSeasonWars();
    expect(all).toHaveLength(100);

    // 1위부터 100위까지 누락·중복 없이 정렬되어야 한다
    expect(all[0].allTimeRank).toBe(1);
    expect(all[99].allTimeRank).toBe(100);
    for (let i = 1; i < all.length; i += 1) {
      expect(all[i - 1].totalWar).toBeGreaterThanOrEqual(all[i].totalWar);
    }

    // 모든 행에서 타자 WAR + 투수 WAR === 합계 WAR (소수 2자리 오차 허용)
    for (const r of all) {
      expect(r.batterWar + r.pitcherWar).toBeCloseTo(r.totalWar, 2);
      expect(r.leagueWarRank).toBeGreaterThanOrEqual(1);
      expect(r.leagueWarRank).toBeLessThanOrEqual(10);
    }

    // 2022 LG 실측 검증 (상위권)
    const lg2022 = all.find((r) => r.year === 2022 && r.teamCode === 'LG');
    expect(lg2022).toBeDefined();
    expect(lg2022!.totalWar).toBeGreaterThan(50);
    expect(lg2022!.allTimeRank).toBeLessThanOrEqual(5);
  });

  it('builds franchise-specific year-by-year WAR breakdown including historical SK->SSG and Nexen->Kiwoom continuity', () => {
    const lg = buildTeamWarReport('LG');
    expect(lg.teamSeasons).toHaveLength(10);
    expect(lg.teamPeak).not.toBeNull();
    expect(lg.teamPeak!.totalWar).toBeCloseTo(lg.teamPeak!.batterWar + lg.teamPeak!.pitcherWar, 2);

    // SK(2017~2020) + SSG(2021~2026) = 10시즌 모두 연결되어야 한다
    const ssg = buildTeamWarReport('SSG');
    expect(ssg.teamSeasons).toHaveLength(10);
    expect(ssg.teamSeasons.find((r) => r.year === 2019)?.seasonShortName).toBe('SK');

    // 넥센(2017~2018) + 키움(2019~2026) = 10시즌 모두 연결되어야 한다
    const kiwoom = buildTeamWarReport('KIWOOM');
    expect(kiwoom.teamSeasons).toHaveLength(10);
    expect(kiwoom.teamSeasons.find((r) => r.year === 2018)?.seasonShortName).toBe('넥센');
  });
});
