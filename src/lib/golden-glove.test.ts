import { describe, expect, it } from 'vitest';
import { computeGoldenGloveRace } from './golden-glove';
import { resolveHitterPosition } from './player-positions';
import { SeasonRecords } from '@/types/season';

const SAMPLE_2026: SeasonRecords = {
  year: 2026,
  teams: [],
  hitters: [
    { rank: 1, qualified: true, name: '허인서', team: '한화', playerId: 'c1', position: '포수', games: 120, avg: 0.291, hits: 110, homeRuns: 20, rbi: 73, steals: 0, obp: 0.356, slg: 0.495, ops: 0.851, war: 3.52 },
    { rank: 2, qualified: true, name: '양의지', team: '두산', playerId: 'c2', position: '포수', games: 127, avg: 0.253, hits: 107, homeRuns: 20, rbi: 73, steals: 2, obp: 0.356, slg: 0.435, ops: 0.791, war: 3.33 },
    { rank: 3, qualified: true, name: '오스틴', team: 'LG', playerId: '1b1', position: '1루수', games: 133, avg: 0.342, hits: 171, homeRuns: 39, rbi: 122, steals: 5, obp: 0.437, slg: 0.658, ops: 1.095, war: 8.71 },
    { rank: 4, qualified: true, name: '디아즈', team: '삼성', playerId: '1b2', position: '1루수', games: 133, avg: 0.3, hits: 153, homeRuns: 25, rbi: 120, steals: 2, obp: 0.38, slg: 0.508, ops: 0.888, war: 3.79 },
    { rank: 5, qualified: true, name: '박민우', team: 'NC', playerId: '2b1', position: '2루수', games: 128, avg: 0.319, hits: 143, homeRuns: 7, rbi: 69, steals: 48, obp: 0.407, slg: 0.438, ops: 0.845, war: 4.86 },
    { rank: 6, qualified: true, name: '김도영', team: 'KIA', playerId: '3b1', position: '3루수', games: 123, avg: 0.31, hits: 140, homeRuns: 40, rbi: 102, steals: 10, obp: 0.414, slg: 0.639, ops: 1.053, war: 6.59 },
    { rank: 7, qualified: true, name: '노시환', team: '한화', playerId: '3b2', position: '3루수', games: 118, avg: 0.281, hits: 132, homeRuns: 27, rbi: 90, steals: 3, obp: 0.359, slg: 0.502, ops: 0.861, war: 3.47 },
    { rank: 8, qualified: true, name: '박성한', team: 'SSG', playerId: 'ss1', position: '유격수', games: 134, avg: 0.329, hits: 162, homeRuns: 4, rbi: 65, steals: 5, obp: 0.426, slg: 0.418, ops: 0.844, war: 5.98 },
    { rank: 9, qualified: true, name: '김주원', team: 'NC', playerId: 'ss2', position: '유격수', games: 121, avg: 0.288, hits: 138, homeRuns: 18, rbi: 59, steals: 30, obp: 0.37, slg: 0.445, ops: 0.815, war: 4.07 },
    { rank: 10, qualified: true, name: '최원준', team: 'KT', playerId: 'of1', position: '외야수', games: 140, avg: 0.356, hits: 208, homeRuns: 9, rbi: 74, steals: 28, obp: 0.433, slg: 0.486, ops: 0.919, war: 7.66 },
    { rank: 11, qualified: true, name: '힐리어드', team: 'KT', playerId: 'of2', position: '외야수', games: 142, avg: 0.304, hits: 171, homeRuns: 44, rbi: 139, steals: 10, obp: 0.374, slg: 0.593, ops: 0.967, war: 6.60 },
    { rank: 12, qualified: true, name: '구자욱', team: '삼성', playerId: 'of3', position: '외야수', games: 114, avg: 0.371, hits: 156, homeRuns: 15, rbi: 102, steals: 6, obp: 0.458, slg: 0.581, ops: 1.039, war: 6.14 },
    { rank: 13, qualified: true, name: '레이예스', team: '롯데', playerId: 'of4', position: '외야수', games: 144, avg: 0.363, hits: 211, homeRuns: 18, rbi: 109, steals: 1, obp: 0.409, slg: 0.528, ops: 0.937, war: 5.89 },
    { rank: 14, qualified: true, name: '강백호', team: '한화', playerId: 'dh1', position: '지명타자', games: 131, avg: 0.285, hits: 145, homeRuns: 34, rbi: 118, steals: 0, obp: 0.354, slg: 0.529, ops: 0.883, war: 3.47 },
    { rank: 15, qualified: true, name: '최형우', team: '삼성', playerId: 'dh2', position: '지명타자', games: 137, avg: 0.301, hits: 148, homeRuns: 18, rbi: 106, steals: 2, obp: 0.386, slg: 0.463, ops: 0.849, war: 3.12 },
  ],
  pitchers: [
    { rank: 1, qualified: true, name: '곽빈', team: '두산', playerId: 'p1', games: 27, era: 2.24, wins: 11, losses: 7, saves: 0, holds: 0, innings: '161', strikeouts: 197, whip: 1.04, war: 6.16 },
    { rank: 2, qualified: true, name: '고영표', team: 'KT', playerId: 'p2', games: 29, era: 3.28, wins: 15, losses: 7, saves: 0, holds: 0, innings: '172 2/3', strikeouts: 183, whip: 1.08, war: 5.22 },
  ],
};

describe('Golden Glove 8 categories (1B, 2B, 3B, SS, OF, C, P, DH) & position mapping', () => {
  it('resolves exact KBO positions including outfielder Reyes/Hilliard, DH Kang Baek-ho, 3B Kim Do-young, and SS Park Sung-han', () => {
    expect(resolveHitterPosition('레이예스', JSON.stringify({ position: '외야수' }))).toBe('외야수');
    expect(resolveHitterPosition('힐리어드', JSON.stringify({ position: '내야수' }))).toBe('외야수');
    expect(resolveHitterPosition('김지찬', JSON.stringify({ position: '내야수' }))).toBe('외야수');
    expect(resolveHitterPosition('문현빈', JSON.stringify({ position: '내야수' }))).toBe('외야수');
    expect(resolveHitterPosition('강백호', JSON.stringify({ position: '내야수' }))).toBe('지명타자');
    expect(resolveHitterPosition('최형우', JSON.stringify({ position: '외야수' }))).toBe('지명타자');
    expect(resolveHitterPosition('김현수', JSON.stringify({ position: '외야수' }))).toBe('1루수');
    expect(resolveHitterPosition('김도영', JSON.stringify({ position: '내야수' }))).toBe('3루수');
    expect(resolveHitterPosition('박성한', JSON.stringify({ position: '내야수' }))).toBe('유격수');
    expect(resolveHitterPosition('오스틴', JSON.stringify({ position: '내야수' }))).toBe('1루수');
    expect(resolveHitterPosition('박민우', JSON.stringify({ position: '내야수' }))).toBe('2루수');
  });

  it('resolves historical season positions and homonyms accurately by year and playerId', () => {
    expect(resolveHitterPosition('김현수', undefined, 2018)).toBe('외야수');
    expect(resolveHitterPosition('김현수', undefined, 2020)).toBe('외야수');
    expect(resolveHitterPosition('김현수', undefined, 2026)).toBe('1루수');
    expect(resolveHitterPosition('채은성', undefined, 2018)).toBe('외야수');
    expect(resolveHitterPosition('채은성', undefined, 2023)).toBe('1루수');
    expect(resolveHitterPosition('김재환', undefined, 2018)).toBe('외야수');
    expect(resolveHitterPosition('강백호', undefined, 2020)).toBe('1루수');
    expect(resolveHitterPosition('김선빈', undefined, 2017)).toBe('유격수');
    expect(resolveHitterPosition('김선빈', undefined, 2021)).toBe('2루수');
    expect(resolveHitterPosition('이재원', undefined, 2018, '76812')).toBe('포수');
    expect(resolveHitterPosition('이재원', undefined, 2022, '68106')).toBe('외야수');
    expect(resolveHitterPosition('이원석', undefined, 2018, '75566')).toBe('3루수');
  });

  it('selects 10 distinct Golden Glove slots by exact defensive position and keeps outfielders out of DH when primary DHs exist', () => {
    const race = computeGoldenGloveRace(SAMPLE_2026);
    expect(race.hasWar).toBe(true);
    expect(race.slots).toHaveLength(10);

    const winnerIds = race.slots.map((s) => s.winner.playerId);
    expect(new Set(winnerIds).size).toBe(10);

    expect(race.categories.PITCHER.winners[0].name).toBe('곽빈');
    expect(race.categories.CATCHER.winners[0].name).toBe('허인서');
    expect(race.categories.FIRST_BASE.winners[0].name).toBe('오스틴');
    expect(race.categories.SECOND_BASE.winners[0].name).toBe('박민우');
    expect(race.categories.THIRD_BASE.winners[0].name).toBe('김도영');
    expect(race.categories.SHORTSTOP.winners[0].name).toBe('박성한');
    expect(race.categories.OUTFIELD.winners.map((w) => w.name)).toEqual([
      '최원준',
      '힐리어드',
      '구자욱',
    ]);
    // 레이예스는 외야수 부문 4위 차점 경합자이며, 지명타자 부문은 전문 지명타자 강백호가 수상한다.
    expect(race.categories.OUTFIELD.runnersUp[0].name).toBe('레이예스');
    expect(race.categories.DH.winners[0].name).toBe('강백호');
    expect(race.categories.DH.runnersUp[0].name).toBe('최형우');
  });

  it('orders the top 5 MVP candidates across hitters and pitchers by WAR', () => {
    const race = computeGoldenGloveRace(SAMPLE_2026);
    expect(race.mvpRace).toHaveLength(5);
    expect(race.mvpRace.map((p) => p.name)).toEqual([
      '오스틴',
      '최원준',
      '힐리어드',
      '김도영',
      '곽빈',
    ]);
    expect(race.mvpRace.find((p) => p.name === '힐리어드')?.positionLabel).toBe('외야수');
    expect(race.mvpRace.find((p) => p.name === '김도영')?.positionLabel).toBe('3루수');
  });
});
