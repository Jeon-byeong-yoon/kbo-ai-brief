import { SeasonHitterRecord, SeasonPitcherRecord, SeasonRecords } from '@/types/season';
import { resolveHitterPosition } from '@/lib/player-positions';

export type GoldenGloveSlotId =
  | 'P'
  | 'C'
  | '1B'
  | '2B'
  | '3B'
  | 'SS'
  | 'OF1'
  | 'OF2'
  | 'OF3'
  | 'DH';

export type GoldenGloveCategoryKey =
  | 'PITCHER'
  | 'CATCHER'
  | 'FIRST_BASE'
  | 'SECOND_BASE'
  | 'THIRD_BASE'
  | 'SHORTSTOP'
  | 'OUTFIELD'
  | 'DH';

export interface GoldenGloveCandidate {
  playerId: string;
  name: string;
  team: string;
  playerType: 'HITTER' | 'PITCHER';
  positionLabel: string;
  war: number;
  score: number;
  headlineStat: string;
  subStat: string;
  metrics: Array<{ label: string; value: string }>;
}

export interface GoldenGloveSlot {
  slotId: GoldenGloveSlotId;
  category: GoldenGloveCategoryKey;
  label: string;
  shortLabel: string;
  winner: GoldenGloveCandidate;
  contenders: GoldenGloveCandidate[];
}

export interface SeasonAwardsRace {
  year: number;
  hasWar: boolean;
  mvpRace: GoldenGloveCandidate[];
  slots: GoldenGloveSlot[];
  categories: Record<
    GoldenGloveCategoryKey,
    {
      title: string;
      quota: number;
      winners: GoldenGloveCandidate[];
      runnersUp: GoldenGloveCandidate[];
    }
  >;
}

const rate = (n: number) => n.toFixed(3).replace(/^0/, '');

function hitterScore(h: SeasonHitterRecord, useWar: boolean): number {
  if (useWar) return h.war;
  return Number((h.ops * 5 + h.homeRuns * 0.04 + h.rbi * 0.015).toFixed(2));
}

function pitcherScore(p: SeasonPitcherRecord, useWar: boolean): number {
  if (useWar) return p.war;
  return Number((Math.max(0, 6 - p.era) * 1.2 + p.wins * 0.18 + p.saves * 0.1 + p.strikeouts * 0.01).toFixed(2));
}

function normalizedPosition(h: SeasonHitterRecord): string {
  const pos = h.position;
  if (
    pos === '포수' ||
    pos === '1루수' ||
    pos === '2루수' ||
    pos === '3루수' ||
    pos === '유격수' ||
    pos === '외야수' ||
    pos === '지명타자'
  ) {
    return pos;
  }
  return resolveHitterPosition(h.name);
}

function toHitterCandidate(
  h: SeasonHitterRecord,
  positionLabel: string,
  useWar: boolean,
): GoldenGloveCandidate {
  const score = hitterScore(h, useWar);
  return {
    playerId: h.playerId,
    name: h.name,
    team: h.team,
    playerType: 'HITTER',
    positionLabel,
    war: h.war,
    score,
    headlineStat: useWar ? `WAR ${h.war.toFixed(2)}` : `OPS ${rate(h.ops)}`,
    subStat: `타율 ${rate(h.avg)} · ${h.homeRuns}홈런 · ${h.rbi}타점`,
    metrics: [
      { label: useWar ? 'WAR' : 'OPS', value: useWar ? h.war.toFixed(2) : rate(h.ops) },
      { label: '타율', value: rate(h.avg) },
      { label: '홈런', value: `${h.homeRuns}` },
      { label: '타점', value: `${h.rbi}` },
      { label: 'OPS', value: rate(h.ops) },
    ],
  };
}

function toPitcherCandidate(p: SeasonPitcherRecord, useWar: boolean): GoldenGloveCandidate {
  const score = pitcherScore(p, useWar);
  return {
    playerId: p.playerId,
    name: p.name,
    team: p.team,
    playerType: 'PITCHER',
    positionLabel: '투수',
    war: p.war,
    score,
    headlineStat: useWar ? `WAR ${p.war.toFixed(2)}` : `ERA ${p.era.toFixed(2)}`,
    subStat: `${p.wins}승 ${p.losses}패 · ERA ${p.era.toFixed(2)} · ${p.strikeouts}K`,
    metrics: [
      { label: useWar ? 'WAR' : '평자', value: useWar ? p.war.toFixed(2) : p.era.toFixed(2) },
      { label: 'ERA', value: p.era.toFixed(2) },
      { label: '다승', value: `${p.wins}승` },
      { label: '이닝', value: p.innings },
      { label: '탈삼진', value: `${p.strikeouts}` },
    ],
  };
}

/**
 * KBO 실제 골든글러브 8개 부문·10명 정원 규격 그대로 수상 유력 후보를 선발한다:
 *  - 투수 (1명)
 *  - 포수 (1명)
 *  - 1루수 (1명)
 *  - 2루수 (1명)
 *  - 3루수 (1명)
 *  - 유격수 (1명)
 *  - 외야수 (3명)
 *  - 지명타자 (1명 · 위 수비 포지션 수상자 8명을 제외한 전체 야수 중 최고 공격 생산력 1명)
 */
export function computeGoldenGloveRace(records: SeasonRecords): SeasonAwardsRace {
  const hasHitterWar = records.hitters.some((h) => h.war > 0);
  const hasPitcherWar = records.pitchers.some((p) => p.war > 0);
  const hasWar = hasHitterWar && hasPitcherWar;

  const pitchers = [...records.pitchers]
    .map((p) => toPitcherCandidate(p, hasPitcherWar))
    .sort((a, b) => b.score - a.score);

  const byFieldPos = (targetPos: string) =>
    records.hitters
      .filter((h) => normalizedPosition(h) === targetPos)
      .map((h) => toHitterCandidate(h, targetPos, hasHitterWar))
      .sort((a, b) => b.score - a.score);

  const catchers = byFieldPos('포수');
  const firstBasemen = byFieldPos('1루수');
  const secondBasemen = byFieldPos('2루수');
  const thirdBasemen = byFieldPos('3루수');
  const shortstops = byFieldPos('유격수');
  const outfielders = byFieldPos('외야수');
  const primaryDhs = byFieldPos('지명타자');

  const selectedIds = new Set<string>();
  const pickTop = (list: GoldenGloveCandidate[], count: number): GoldenGloveCandidate[] => {
    const picked: GoldenGloveCandidate[] = [];
    for (const item of list) {
      if (picked.length >= count) break;
      if (!selectedIds.has(item.playerId)) {
        selectedIds.add(item.playerId);
        picked.push(item);
      }
    }
    return picked;
  };

  const pWinners = pickTop(pitchers, 1);
  const cWinners = pickTop(catchers, 1);
  const fbWinners = pickTop(firstBasemen, 1);
  const sbWinners = pickTop(secondBasemen, 1);
  const tbWinners = pickTop(thirdBasemen, 1);
  const ssWinners = pickTop(shortstops, 1);
  const ofWinners = pickTop(outfielders, 3);

  // 지명타자(DH): 주 포지션이 '지명타자'인 후보(강백호·최형우·김재환·홍성흔 등)를 우선 선발하며,
  // 해당 시즌에 등록된 전문 지명타자가 부족할 때만 미선발 타자로 보충한다.
  const fallbackDhPool = records.hitters
    .filter((h) => !selectedIds.has(h.playerId) && normalizedPosition(h) !== '지명타자')
    .map((h) => toHitterCandidate(h, '지명타자', hasHitterWar))
    .sort((a, b) => b.score - a.score);
  const dhPool = [...primaryDhs, ...fallbackDhPool];
  const dhWinners = pickTop(dhPool, 1);

  const categories: SeasonAwardsRace['categories'] = {
    PITCHER: {
      title: '투수 부문 (1명)',
      quota: 1,
      winners: pWinners,
      runnersUp: pitchers.slice(1, 5),
    },
    CATCHER: {
      title: '포수 부문 (1명)',
      quota: 1,
      winners: cWinners,
      runnersUp: catchers.slice(1, 5),
    },
    FIRST_BASE: {
      title: '1루수 부문 (1명)',
      quota: 1,
      winners: fbWinners,
      runnersUp: firstBasemen.slice(1, 5),
    },
    SECOND_BASE: {
      title: '2루수 부문 (1명)',
      quota: 1,
      winners: sbWinners,
      runnersUp: secondBasemen.slice(1, 5),
    },
    THIRD_BASE: {
      title: '3루수 부문 (1명)',
      quota: 1,
      winners: tbWinners,
      runnersUp: thirdBasemen.slice(1, 5),
    },
    SHORTSTOP: {
      title: '유격수 부문 (1명)',
      quota: 1,
      winners: ssWinners,
      runnersUp: shortstops.slice(1, 5),
    },
    OUTFIELD: {
      title: '외야수 부문 (3명 · LF/CF/RF)',
      quota: 3,
      winners: ofWinners,
      runnersUp: outfielders.slice(3, 7),
    },
    DH: {
      title: '지명타자 부문 (1명)',
      quota: 1,
      winners: dhWinners,
      runnersUp: dhPool.slice(1, 5),
    },
  };

  const slots: GoldenGloveSlot[] = [];

  if (pWinners[0]) {
    slots.push({
      slotId: 'P',
      category: 'PITCHER',
      label: '투수 골든글러브',
      shortLabel: '투수 (P)',
      winner: pWinners[0],
      contenders: pitchers.slice(0, 4),
    });
  }
  if (cWinners[0]) {
    slots.push({
      slotId: 'C',
      category: 'CATCHER',
      label: '포수 골든글러브',
      shortLabel: '포수 (C)',
      winner: cWinners[0],
      contenders: catchers.slice(0, 4),
    });
  }
  if (fbWinners[0]) {
    slots.push({
      slotId: '1B',
      category: 'FIRST_BASE',
      label: '1루수 골든글러브',
      shortLabel: '1루수 (1B)',
      winner: fbWinners[0],
      contenders: firstBasemen.slice(0, 4),
    });
  }
  if (sbWinners[0]) {
    slots.push({
      slotId: '2B',
      category: 'SECOND_BASE',
      label: '2루수 골든글러브',
      shortLabel: '2루수 (2B)',
      winner: sbWinners[0],
      contenders: secondBasemen.slice(0, 4),
    });
  }
  if (tbWinners[0]) {
    slots.push({
      slotId: '3B',
      category: 'THIRD_BASE',
      label: '3루수 골든글러브',
      shortLabel: '3루수 (3B)',
      winner: tbWinners[0],
      contenders: thirdBasemen.slice(0, 4),
    });
  }
  if (ssWinners[0]) {
    slots.push({
      slotId: 'SS',
      category: 'SHORTSTOP',
      label: '유격수 골든글러브',
      shortLabel: '유격수 (SS)',
      winner: ssWinners[0],
      contenders: shortstops.slice(0, 4),
    });
  }

  const ofLabels: Array<[GoldenGloveSlotId, string, string]> = [
    ['OF1', '외야수 골든글러브 #1', '외야수 #1'],
    ['OF2', '외야수 골든글러브 #2', '외야수 #2'],
    ['OF3', '외야수 골든글러브 #3', '외야수 #3'],
  ];
  ofWinners.forEach((winner, idx) => {
    const [slotId, label, shortLabel] = ofLabels[idx];
    slots.push({
      slotId,
      category: 'OUTFIELD',
      label,
      shortLabel,
      winner,
      contenders: outfielders.slice(0, 6),
    });
  });

  if (dhWinners[0]) {
    slots.push({
      slotId: 'DH',
      category: 'DH',
      label: '지명타자 골든글러브',
      shortLabel: '지명타자 (DH)',
      winner: dhWinners[0],
      contenders: dhPool.slice(0, 4),
    });
  }

  // 시즌 MVP 레이스 Top 5 (투수 + 타자 통합 WAR/점수 상위 5명)
  const allCandidates = [
    ...records.hitters.map((h) => toHitterCandidate(h, normalizedPosition(h), hasHitterWar)),
    ...pitchers,
  ].sort((a, b) => b.score - a.score);

  const mvpRace: GoldenGloveCandidate[] = [];
  const seenMvp = new Set<string>();
  for (const cand of allCandidates) {
    if (mvpRace.length >= 5) break;
    if (!seenMvp.has(cand.playerId)) {
      seenMvp.add(cand.playerId);
      mvpRace.push(cand);
    }
  }

  return {
    year: records.year,
    hasWar,
    mvpRace,
    slots,
    categories,
  };
}
