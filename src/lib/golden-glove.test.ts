import { describe, expect, it } from 'vitest';
import { computeGoldenGloveRace } from './golden-glove';
import { SeasonRecords } from '@/types/season';

const SAMPLE_2026: SeasonRecords = {
  year: 2026,
  teams: [],
  hitters: [
    { rank: 1, qualified: true, name: '허인서', team: '한화', playerId: 'c1', position: '포수', games: 120, avg: 0.291, hits: 110, homeRuns: 20, rbi: 73, steals: 0, obp: 0.356, slg: 0.495, ops: 0.851, war: 3.52 },
    { rank: 2, qualified: true, name: '양의지', team: '두산', playerId: 'c2', position: '포수', games: 127, avg: 0.253, hits: 107, homeRuns: 20, rbi: 73, steals: 2, obp: 0.356, slg: 0.435, ops: 0.791, war: 3.33 },
    { rank: 3, qualified: true, name: '오스틴', team: 'LG', playerId: 'if1', position: '내야수', games: 133, avg: 0.342, hits: 171, homeRuns: 39, rbi: 122, steals: 5, obp: 0.437, slg: 0.658, ops: 1.095, war: 8.71 },
    { rank: 4, qualified: true, name: '김도영', team: 'KIA', playerId: 'if2', position: '내야수', games: 123, avg: 0.31, hits: 140, homeRuns: 40, rbi: 102, steals: 10, obp: 0.414, slg: 0.639, ops: 1.053, war: 6.59 },
    { rank: 5, qualified: true, name: '박성한', team: 'SSG', playerId: 'if3', position: '내야수', games: 134, avg: 0.329, hits: 162, homeRuns: 4, rbi: 65, steals: 5, obp: 0.426, slg: 0.418, ops: 0.844, war: 5.98 },
    { rank: 6, qualified: true, name: '힐리어드', team: 'KT', playerId: 'if4', position: '내야수', games: 131, avg: 0.303, hits: 156, homeRuns: 39, rbi: 123, steals: 10, obp: 0.372, slg: 0.583, ops: 0.955, war: 5.88 },
    { rank: 7, qualified: true, name: '박민우', team: 'NC', playerId: 'if5', position: '내야수', games: 128, avg: 0.319, hits: 143, homeRuns: 7, rbi: 69, steals: 48, obp: 0.407, slg: 0.438, ops: 0.845, war: 4.86 },
    { rank: 8, qualified: true, name: '최원준', team: 'KT', playerId: 'of1', position: '외야수', games: 129, avg: 0.343, hits: 182, homeRuns: 9, rbi: 70, steals: 27, obp: 0.426, slg: 0.474, ops: 0.9, war: 6.58 },
    { rank: 9, qualified: true, name: '구자욱', team: '삼성', playerId: 'of2', position: '외야수', games: 112, avg: 0.369, hits: 153, homeRuns: 15, rbi: 102, steals: 6, obp: 0.456, slg: 0.576, ops: 1.032, war: 5.83 },
    { rank: 10, qualified: true, name: '레이예스', team: '롯데', playerId: 'of3', position: '외야수', games: 132, avg: 0.357, hits: 189, homeRuns: 16, rbi: 101, steals: 1, obp: 0.408, slg: 0.521, ops: 0.929, war: 5.35 },
    { rank: 11, qualified: true, name: '페라자', team: '한화', playerId: 'of4', position: '외야수', games: 128, avg: 0.289, hits: 129, homeRuns: 20, rbi: 67, steals: 10, obp: 0.408, slg: 0.498, ops: 0.906, war: 5.02 },
  ],
  pitchers: [
    { rank: 1, qualified: true, name: '곽빈', team: '두산', playerId: 'p1', games: 26, era: 2.26, wins: 11, losses: 7, saves: 0, holds: 0, innings: '155', strikeouts: 186, whip: 1.06, war: 5.79 },
    { rank: 2, qualified: true, name: '올러', team: 'KIA', playerId: 'p2', games: 27, era: 2.81, wins: 11, losses: 9, saves: 0, holds: 0, innings: '160 1/3', strikeouts: 167, whip: 1.12, war: 4.82 },
  ],
};

describe('Golden Glove Best 10 & Season MVP race', () => {
  it('selects 10 distinct Golden Glove slots without duplicate players and assigns remaining top hitter to DH', () => {
    const race = computeGoldenGloveRace(SAMPLE_2026);
    expect(race.hasWar).toBe(true);
    expect(race.slots).toHaveLength(10);

    const winnerIds = race.slots.map((s) => s.winner.playerId);
    expect(new Set(winnerIds).size).toBe(10);

    expect(race.categories.PITCHER.winners[0].name).toBe('곽빈');
    expect(race.categories.CATCHER.winners[0].name).toBe('허인서');
    expect(race.categories.INFIELD.winners.map((w) => w.name)).toEqual([
      '오스틴',
      '김도영',
      '박성한',
      '힐리어드',
    ]);
    expect(race.categories.OUTFIELD.winners.map((w) => w.name)).toEqual([
      '최원준',
      '구자욱',
      '레이예스',
    ]);
    // 페라자 (WAR 5.02) is the highest WAR remaining hitter after 4 IF + 3 OF + 1 C
    expect(race.categories.DH.winners[0].name).toBe('페라자');
  });

  it('orders the top 5 MVP candidates across hitters and pitchers by WAR', () => {
    const race = computeGoldenGloveRace(SAMPLE_2026);
    expect(race.mvpRace).toHaveLength(5);
    expect(race.mvpRace.map((p) => p.name)).toEqual([
      '오스틴',
      '김도영',
      '최원준',
      '박성한',
      '힐리어드',
    ]);
    expect(race.mvpRace[0].score).toBeGreaterThanOrEqual(race.mvpRace[4].score);
  });
});
