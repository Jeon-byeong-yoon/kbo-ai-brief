import { describe, expect, it } from 'vitest';
import {
  FA_2027,
  FA_2028_CANDIDATES,
  TEAM_NEEDS_2026,
  positionWarRank,
  predictDestination,
  simulateFASignings,
} from './fa-market';

describe('FA market snapshot & multi-factor destination model', () => {
  it('matches the 22 KBO approved players, 15 confirmed contracts (as of 2026-12-21), and 2026 stats', () => {
    expect(FA_2027).toHaveLength(22);
    expect(new Set(FA_2027.map((player) => player.name)).size).toBe(22);
    expect(FA_2027.every((player) => Boolean(player.stats?.playerId && player.stats?.summaryLine))).toBe(true);

    const signed = FA_2027.filter((player) => player.contract);
    expect(signed).toHaveLength(15);
    expect(signed.map((player) => player.name).sort()).toEqual([
      '구자욱',
      '김상수',
      '김태군',
      '김호령',
      '문승원',
      '박동원',
      '박상원',
      '배정대',
      '양의지',
      '오태곤',
      '원태인',
      '전병우',
      '정수빈',
      '최지훈',
      '홍창기',
    ]);

    const koo = FA_2027.find((p) => p.name === '구자욱')!;
    expect(koo.team).toBe('SAMSUNG');
    expect(koo.contract?.team).toBe('SSG');
    expect(koo.contract?.years).toBe('8년');
    expect(koo.contract?.maxEok).toBe(308);

    const hong = FA_2027.find((p) => p.name === '홍창기')!;
    expect(hong.team).toBe('LG');
    expect(hong.contract?.team).toBe('KIA');
    expect(hong.contract?.maxEok).toBe(100);

    const won = FA_2027.find((p) => p.name === '원태인')!;
    expect(won.contract?.team).toBe('SAMSUNG');
    expect(won.contract?.maxEok).toBe(195);

    const park = FA_2027.find((p) => p.name === '박동원')!;
    expect(park.team).toBe('LG');
    expect(park.contract?.team).toBe('DOOSAN');
    expect(park.contract?.maxEok).toBe(50);

    const jung = FA_2027.find((p) => p.name === '정수빈')!;
    expect(jung.contract?.team).toBe('DOOSAN');
    expect(jung.contract?.maxEok).toBe(44);

    const kimtg = FA_2027.find((p) => p.name === '김태군')!;
    expect(kimtg.contract?.team).toBe('KIA');
    expect(kimtg.contract?.maxEok).toBe(25);
  });

  it('keeps unconfirmed outcomes separate and produces normalized Top 3 destination probabilities', () => {
    expect(FA_2028_CANDIDATES).toHaveLength(34);
    expect(new Set(FA_2028_CANDIDATES.map((player) => player.name)).size).toBe(34);
    expect(FA_2028_CANDIDATES.every((player) => Boolean(player.stats?.playerId))).toBe(true);

    const pending = FA_2027.filter((player) => !player.contract);
    expect(pending).toHaveLength(7);
    for (const player of pending) {
      const pred = predictDestination(player);
      expect(pred).not.toBeNull();
      expect(pred?.confidence).toBe('낮음');
      expect(pred?.topCandidates).toHaveLength(3);

      const probSum = pred!.topCandidates.reduce((acc, c) => acc + c.probability, 0);
      expect(probSum).toBe(100);
      expect(pred!.topCandidates[0].probability).toBeGreaterThanOrEqual(pred!.topCandidates[1].probability);
      expect(pred!.topCandidates[1].probability).toBeGreaterThanOrEqual(pred!.topCandidates[2].probability);
      expect(new Set(pred!.topCandidates.map((c) => c.team)).size).toBe(3);
    }

    expect(FA_2027.filter((player) => player.contract).every((player) => predictDestination(player) === null)).toBe(true);
  });

  it('ranks team positional WAR deficits accurately for demand scoring', () => {
    expect(Object.keys(TEAM_NEEDS_2026)).toHaveLength(10);
    expect(positionWarRank('HANWHA', '포수')).toBe(1);
    expect(positionWarRank('LG', '포수')).toBe(10);
    expect(positionWarRank('SAMSUNG', '불펜')).toBe(1);
    expect(positionWarRank('KIWOOM', '불펜')).toBe(10);
  });

  it('simulates GM FA signings, positional WAR rank upgrades, and compensation rules accurately', () => {
    // KT retaining 오윤석·김민혁 and signing external B-grade outfielder 권희동 (+0.47 WAR)
    const sim = simulateFASignings('KT', ['오윤석', '김민혁', '권희동']);
    expect(sim.retainedPlayers.map((p) => p.name).sort()).toEqual(['김민혁', '오윤석']);
    expect(sim.lostOwnPlayers.map((p) => p.name).sort()).toEqual(['김민수', '한승혁']);
    expect(sim.externalSignings.map((p) => p.name)).toEqual(['권희동']);
    expect(sim.addedExternalWar).toBeCloseTo(0.47, 2);

    expect(sim.compensationSummary.gradeBCount).toBe(1);
    expect(sim.compensationSummary.protected25Count).toBe(1);
  });

  it('reflects post-Koo SSG cap constraints for remaining unsigned FAs', () => {
    const kwon = predictDestination(FA_2027.find((p) => p.name === '권희동')!)!;
    expect(kwon.topCandidates.map((c) => c.team)).toContain('NC');
    expect(kwon.topCandidates.map((c) => c.team)).not.toContain('SSG');

    const choi = predictDestination(FA_2027.find((p) => p.name === '최재훈')!)!;
    expect(choi.topCandidates).toHaveLength(3);
  });
});
