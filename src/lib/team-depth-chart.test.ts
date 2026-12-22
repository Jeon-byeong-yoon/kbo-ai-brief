import { describe, it, expect } from 'vitest';
import { buildTeamDepthChart2027 } from './team-depth-chart';
import { TEAM_CODES } from './team-assets';

describe('2027 team depth chart (starters, backups, rotation, bullpen with offseason & 3+1 moves)', () => {
  it('builds complete 9-position hitter depth and 5-man rotation + bullpen for all 10 KBO teams', () => {
    for (const code of TEAM_CODES) {
      const chart = buildTeamDepthChart2027(code);
      expect(chart.hitters).toHaveLength(7); // C, 1B, 2B, 3B, SS, OF(3), DH
      expect(chart.summary.starterHittersCount).toBe(9);
      expect(chart.rotation.length).toBeGreaterThanOrEqual(4);
      expect(chart.rotation.length).toBeLessThanOrEqual(5);
      expect(chart.closer).not.toBeNull();
      expect(chart.setupRelievers.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('reflects confirmed domestic transfers (구자욱→SSG, 박동원→두산, 홍창기→KIA) and removes from former teams', () => {
    const ssg = buildTeamDepthChart2027('SSG');
    const samsung = buildTeamDepthChart2027('SAMSUNG');
    const ssgOfNames = ssg.hitters.find((g) => g.positionKey === 'OF')!.starters.map((p) => p.name);
    const samsungAllNames = samsung.hitters.flatMap((g) => [...g.starters, ...g.backups]).map((p) => p.name);

    expect(ssgOfNames).toContain('구자욱');
    expect(samsungAllNames).not.toContain('구자욱');

    const doosan = buildTeamDepthChart2027('DOOSAN');
    const lg = buildTeamDepthChart2027('LG');
    const doosanCatchers = [
      ...doosan.hitters.find((g) => g.positionKey === 'C')!.starters,
      ...doosan.hitters.find((g) => g.positionKey === 'C')!.backups,
    ].map((p) => p.name);
    expect(doosanCatchers).toContain('양의지');
    expect(doosanCatchers).toContain('박동원');
    expect(lg.hitters.flatMap((g) => [...g.starters, ...g.backups]).map((p) => p.name)).not.toContain('박동원');

    const kia = buildTeamDepthChart2027('KIA');
    expect(kia.hitters.flatMap((g) => [...g.starters, ...g.backups]).map((p) => p.name)).toContain('홍창기');
  });

  it('excludes departed 2026 foreign players and places new/pending 2027 foreign slots cleanly', () => {
    const lg = buildTeamDepthChart2027('LG');
    const lgPitcherNames = [
      ...lg.rotation,
      ...lg.rotationBackups,
      ...(lg.closer ? [lg.closer] : []),
      ...lg.setupRelievers,
      ...lg.bullpenBackups,
    ].map((p) => p.name);

    expect(lgPitcherNames).toContain('앤더스 톨허스트');
    expect(lgPitcherNames).toContain('트리스탄 백');
    expect(lgPitcherNames).not.toContain('웰스');
    expect(lgPitcherNames).not.toContain('카라스코');

    const doosan = buildTeamDepthChart2027('DOOSAN');
    expect(doosan.summary.pendingForeignCount).toBe(2);
    expect(doosan.rotation.some((p) => p.isPendingSlot && p.name === '아직 미정')).toBe(true);
  });
});
