import { SeasonHitterRecord, SeasonPitcherRecord, SeasonRecords } from '@/types/season';

export type GoldenGloveSlotId =
  | 'P'
  | 'C'
  | 'IF1'
  | 'IF2'
  | 'IF3'
  | 'IF4'
  | 'OF1'
  | 'OF2'
  | 'OF3'
  | 'DH';

export type GoldenGloveCategoryKey = 'PITCHER' | 'CATCHER' | 'INFIELD' | 'OUTFIELD' | 'DH';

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
  // 2016년 이전처럼 타자 WAR 이 없는 시즌은 OPS 와 홈런·타점 기여도로 정렬한다.
  return Number((h.ops * 5 + h.homeRuns * 0.04 + h.rbi * 0.015).toFixed(2));
}

function pitcherScore(p: SeasonPitcherRecord, useWar: boolean): number {
  if (useWar) return p.war;
  // 2013년 이전처럼 투수 WAR 도 없는 시즌은 평균자책·다승·탈삼진으로 정렬한다.
  return Number((Math.max(0, 6 - p.era) * 1.2 + p.wins * 0.18 + p.saves * 0.1 + p.strikeouts * 0.01).toFixed(2));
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
 * 한 시즌의 기록에서 KBO 골든글러브 10개 포지션 슬롯(투수 1, 포수 1, 내야수 4, 외야수 3, 지명타자 1)과
 * 시즌 MVP 레이스 Top 5를 산출한다.
 *
 * 네이버 선수 프로필의 포지션은 '투수', '포수', '내야수', '외야수' 4분류이므로:
 *  - 투수 상위 1명, 포수 상위 1명, 내야수 상위 4명(1B·2B·3B·SS), 외야수 상위 3명(LF·CF·RF)을 먼저 선발하고
 *  - 남은 야수 중 공격 생산력(WAR / OPS)이 가장 높은 1명을 지명타자(DH) 슬롯으로 배정한다.
 */
export function computeGoldenGloveRace(records: SeasonRecords): SeasonAwardsRace {
  const hasHitterWar = records.hitters.some((h) => h.war > 0);
  const hasPitcherWar = records.pitchers.some((p) => p.war > 0);
  const hasWar = hasHitterWar && hasPitcherWar;

  const pitchers = [...records.pitchers]
    .map((p) => toPitcherCandidate(p, hasPitcherWar))
    .sort((a, b) => b.score - a.score);

  const catchers = records.hitters
    .filter((h) => h.position === '포수')
    .map((h) => toHitterCandidate(h, '포수', hasHitterWar))
    .sort((a, b) => b.score - a.score);

  const infielders = records.hitters
    .filter((h) => (h.position ?? '내야수') === '내야수')
    .map((h) => toHitterCandidate(h, '내야수', hasHitterWar))
    .sort((a, b) => b.score - a.score);

  const outfielders = records.hitters
    .filter((h) => h.position === '외야수')
    .map((h) => toHitterCandidate(h, '외야수', hasHitterWar))
    .sort((a, b) => b.score - a.score);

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
  const ifWinners = pickTop(infielders, 4);
  const ofWinners = pickTop(outfielders, 3);

  // 지명타자(DH): 위 9명에 뽑히지 않은 전체 타자 중 WAR(또는 OPS) 상위권
  const dhPool = records.hitters
    .filter((h) => !selectedIds.has(h.playerId))
    .map((h) => toHitterCandidate(h, '지명타자', hasHitterWar))
    .sort((a, b) => b.score - a.score);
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
    INFIELD: {
      title: '내야수 부문 (4명 · 1B/2B/3B/SS)',
      quota: 4,
      winners: ifWinners,
      runnersUp: infielders.slice(4, 8),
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

  const ifLabels: Array<[GoldenGloveSlotId, string, string]> = [
    ['IF1', '내야수 골든글러브 #1', '내야 1위'],
    ['IF2', '내야수 골든글러브 #2', '내야 2위'],
    ['IF3', '내야수 골든글러브 #3', '내야 3위'],
    ['IF4', '내야수 골든글러브 #4', '내야 4위'],
  ];
  ifWinners.forEach((winner, idx) => {
    const [slotId, label, shortLabel] = ifLabels[idx];
    slots.push({
      slotId,
      category: 'INFIELD',
      label,
      shortLabel,
      winner,
      contenders: infielders.slice(0, 7),
    });
  });

  const ofLabels: Array<[GoldenGloveSlotId, string, string]> = [
    ['OF1', '외야수 골든글러브 #1', '외야 1위'],
    ['OF2', '외야수 골든글러브 #2', '외야 2위'],
    ['OF3', '외야수 골든글러브 #3', '외야 3위'],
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
    ...records.hitters.map((h) => toHitterCandidate(h, h.position ?? '야수', hasHitterWar)),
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
