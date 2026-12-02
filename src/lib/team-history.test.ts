import { describe, expect, it } from 'vitest';
import {
  buildTeamTimelineEntry,
  FranchiseBestCandidate,
  selectFranchiseBestTen,
} from './team-history';

describe('Team 19-year Franchise Timeline & All-Time Best 10 selector', () => {
  it('computes regular rank, final rank, and championship flag from raw season team rows', () => {
    const rows2026 = [
      { teamId: 'KT', teamShortName: 'KT', ranking: 2, winGameCount: 90, loseGameCount: 49, drawnGameCount: 5, wra: 0.647, offenseOps: 0.783, defenseEra: 4.14 },
      { teamId: 'SS', teamShortName: '삼성', ranking: 1, winGameCount: 83, loseGameCount: 58, drawnGameCount: 3, wra: 0.589, offenseOps: 0.776, defenseEra: 4.31 },
      { teamId: 'HT', teamShortName: 'KIA', ranking: 3, winGameCount: 79, loseGameCount: 63, drawnGameCount: 2, wra: 0.556, offenseOps: 0.782, defenseEra: 4.27 },
      { teamId: 'LG', teamShortName: 'LG', ranking: 4, winGameCount: 78, loseGameCount: 65, drawnGameCount: 1, wra: 0.545, offenseOps: 0.752, defenseEra: 4.81 },
      { teamId: 'OB', teamShortName: '두산', ranking: 5, winGameCount: 73, loseGameCount: 66, drawnGameCount: 5, wra: 0.525, offenseOps: 0.731, defenseEra: 3.86 },
      { teamId: 'SK', teamShortName: 'SSG', ranking: 6, winGameCount: 65, loseGameCount: 74, drawnGameCount: 5, wra: 0.468, offenseOps: 0.736, defenseEra: 5.16 },
      { teamId: 'LT', teamShortName: '롯데', ranking: 7, winGameCount: 64, loseGameCount: 77, drawnGameCount: 3, wra: 0.454, offenseOps: 0.733, defenseEra: 4.72 },
      { teamId: 'NC', teamShortName: 'NC', ranking: 8, winGameCount: 64, loseGameCount: 78, drawnGameCount: 2, wra: 0.451, offenseOps: 0.75, defenseEra: 4.79 },
      { teamId: 'HH', teamShortName: '한화', ranking: 9, winGameCount: 57, loseGameCount: 83, drawnGameCount: 4, wra: 0.407, offenseOps: 0.776, defenseEra: 5.26 },
      { teamId: 'WO', teamShortName: '키움', ranking: 10, winGameCount: 50, loseGameCount: 90, drawnGameCount: 4, wra: 0.357, offenseOps: 0.684, defenseEra: 5.3 },
    ];

    const ss = buildTeamTimelineEntry(2026, 'SAMSUNG', rows2026)!;
    expect(ss.regularRank).toBe(2);
    expect(ss.finalRank).toBe(1);
    expect(ss.isChampion).toBe(true);
    expect(ss.madePostseason).toBe(true);

    const wo = buildTeamTimelineEntry(2026, 'KIWOOM', rows2026)!;
    expect(wo.regularRank).toBe(10);
    expect(wo.isChampion).toBe(false);
    expect(wo.madePostseason).toBe(false);
  });

  it('deduplicates repeat players by peak single-season WAR and builds 10 distinct franchise slots', () => {
    const hitters: FranchiseBestCandidate[] = [
      // Same player (구자욱) across two years -> peak year 2026 (6.14) should be chosen once
      { playerId: '62404', name: '구자욱', year: 2024, position: '외야수', playerType: 'HITTER', war: 5.5, headlineStat: 'WAR 5.50', subStat: '' },
      { playerId: '62404', name: '구자욱', year: 2026, position: '외야수', playerType: 'HITTER', war: 6.14, headlineStat: 'WAR 6.14', subStat: '' },
      { playerId: '50458', name: '김지찬', year: 2026, position: '외야수', playerType: 'HITTER', war: 3.38, headlineStat: 'WAR 3.38', subStat: '' },
      { playerId: '67449', name: '김성윤', year: 2026, position: '외야수', playerType: 'HITTER', war: 2.71, headlineStat: 'WAR 2.71', subStat: '' },
      { playerId: '54400', name: '디아즈', year: 2026, position: '1루수', playerType: 'HITTER', war: 4.17, headlineStat: 'WAR 4.17', subStat: '' },
      { playerId: '62234', name: '류지혁', year: 2026, position: '2루수', playerType: 'HITTER', war: 2.65, headlineStat: 'WAR 2.65', subStat: '' },
      { playerId: '52430', name: '김영웅', year: 2024, position: '3루수', playerType: 'HITTER', war: 3.9, headlineStat: 'WAR 3.90', subStat: '' },
      { playerId: '52415', name: '이재현', year: 2024, position: '유격수', playerType: 'HITTER', war: 3.4, headlineStat: 'WAR 3.40', subStat: '' },
      { playerId: '74540', name: '강민호', year: 2024, position: '포수', playerType: 'HITTER', war: 3.8, headlineStat: 'WAR 3.80', subStat: '' },
      { playerId: '72443', name: '최형우', year: 2026, position: '지명타자', playerType: 'HITTER', war: 3.12, headlineStat: 'WAR 3.12', subStat: '' },
    ];
    const pitchers: FranchiseBestCandidate[] = [
      { playerId: '69446', name: '원태인', year: 2024, position: '투수', playerType: 'PITCHER', war: 5.1, headlineStat: 'WAR 5.10', subStat: '' },
      { playerId: '69446', name: '원태인', year: 2026, position: '투수', playerType: 'PITCHER', war: 3.1, headlineStat: 'WAR 3.10', subStat: '' },
      { playerId: '53375', name: '후라도', year: 2026, position: '투수', playerType: 'PITCHER', war: 2.91, headlineStat: 'WAR 2.91', subStat: '' },
    ];

    const bestTen = selectFranchiseBestTen(hitters, pitchers);
    expect(bestTen).toHaveLength(10);
    expect(new Set(bestTen.map((s) => s.winner.playerId)).size).toBe(10);

    const of1 = bestTen.find((s) => s.slotId === 'OF1')!;
    expect(of1.winner.name).toBe('구자욱');
    expect(of1.winner.year).toBe(2026);

    const pSlot = bestTen.find((s) => s.slotId === 'P')!;
    expect(pSlot.winner.name).toBe('원태인');
    expect(pSlot.winner.year).toBe(2024);
    expect(pSlot.runnersUp[0].name).toBe('후라도');
  });
});
