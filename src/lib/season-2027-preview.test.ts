import { describe, it, expect } from 'vitest';
import { buildSeason2027Preview, FOREIGN_ROSTERS_2027 } from './season-2027-preview';
import { TEAM_CODES } from './team-assets';

describe('2027 season standings & championship preview (2026 WAR + offseason moves + 3+1 foreign rosters)', () => {
  it('computes 10-team 2027 projected WAR, net offseason deltas, and normalized Monte Carlo championship odds', () => {
    const report = buildSeason2027Preview({ iterations: 4000 });
    expect(report.teams).toHaveLength(10);
    expect(report.totalMovesReflected).toBeGreaterThanOrEqual(15);

    // 우승 확률 합계는 약 100%, PS 진출 확률 합계는 약 500% (10팀 중 5팀 진출)
    const champSum = report.teams.reduce((a, t) => a + t.championshipOdds, 0);
    const psSum = report.teams.reduce((a, t) => a + t.playoffOdds, 0);
    expect(champSum).toBeGreaterThan(99);
    expect(champSum).toBeLessThan(101);
    expect(psSum).toBeGreaterThan(498);
    expect(psSum).toBeLessThan(502);

    // 구자욱 이적(삼성 -> SSG)이 순변동 WAR에 정확히 반영되어야 한다
    const ssg = report.teams.find((t) => t.teamCode === 'SSG')!;
    const samsung = report.teams.find((t) => t.teamCode === 'SAMSUNG')!;
    expect(ssg.deltaTotalWar).toBeGreaterThan(5);
    expect(samsung.deltaTotalWar).toBeLessThan(-5);
    expect(ssg.inMoves.some((m) => m.name === '구자욱')).toBe(true);
    expect(samsung.outMoves.some((m) => m.name === '구자욱')).toBe(true);

    // 모든 구단에서 projectedTotalWar === totalWar2026 + deltaTotalWar
    for (const t of report.teams) {
      expect(t.projectedTotalWar).toBeCloseTo(t.totalWar2026 + t.deltaTotalWar, 2);
      expect(t.projectedRank).toBeGreaterThanOrEqual(1);
      expect(t.projectedRank).toBeLessThanOrEqual(10);
    }
  });

  it('includes exactly 4 slots (3 foreign + 1 Asian quota) for every one of the 10 KBO teams', () => {
    for (const code of TEAM_CODES) {
      const roster = FOREIGN_ROSTERS_2027[code];
      expect(roster).toHaveLength(4);
      const asian = roster.filter((s) => s.category === 'ASIAN_QUOTA');
      expect(asian).toHaveLength(1);
      expect(asian[0].status).not.toBe('아직 미정'); // 2027 아시아쿼터 10개 구단 전원 확정
    }
    const pendingSlots = TEAM_CODES.flatMap((c) =>
      FOREIGN_ROSTERS_2027[c].filter((s) => s.status === '아직 미정'),
    );
    expect(pendingSlots.length).toBeGreaterThan(0);
    for (const slot of pendingSlots) {
      expect(slot.name).toBe('아직 미정');
    }
  });

  it('adjusts team WAR when toggling unsigned FAs between retain and leave modes', () => {
    const retain = buildSeason2027Preview({ iterations: 2000, unsignedMode: 'retain' });
    const leave = buildSeason2027Preview({ iterations: 2000, unsignedMode: 'leave' });

    const ncRetain = retain.teams.find((t) => t.teamCode === 'NC')!;
    const ncLeave = leave.teams.find((t) => t.teamCode === 'NC')!;
    // 권희동(+0.47 WAR) 미계약 이탈 가정 시 NC 예상 WAR 감소
    expect(ncLeave.projectedTotalWar).toBeLessThan(ncRetain.projectedTotalWar);
  });
});
