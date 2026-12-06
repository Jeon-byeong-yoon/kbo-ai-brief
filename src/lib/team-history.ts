import { fetchNaverJson, REVALIDATE } from '@/lib/naver';
import { resolveHitterPosition } from '@/lib/player-positions';
import { getTeamHistorySnapshot, SNAPSHOT_MAX_YEAR } from '@/lib/snapshots';
import { findTeam, naverCodeOf, TEAM_ASSETS, TeamCode } from '@/lib/team-assets';
import { POSTSEASON_BY_YEAR } from '@/lib/postseason-2026';
import { buildTeamWarReport, type TeamWarReport } from '@/lib/team-war';
import { FIRST_SEASON } from '@/types/season';
import { ADVANCED_FROM } from '@/types/player-career';

export type FranchiseSlotId =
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

export interface TeamHistorySeason {
  year: number;
  teamCount: number;
  regularRank: number;
  finalRank: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  ops: number;
  era: number;
  isChampion: boolean;
  madePostseason: boolean;
}

export interface FranchiseBestCandidate {
  playerId: string;
  name: string;
  year: number;
  position: string;
  playerType: 'HITTER' | 'PITCHER';
  war: number;
  headlineStat: string;
  subStat: string;
}

export interface FranchiseBestSlot {
  slotId: FranchiseSlotId;
  shortLabel: string;
  label: string;
  winner: FranchiseBestCandidate;
  runnersUp: FranchiseBestCandidate[];
}

export interface TeamFranchiseHistory {
  teamCode: TeamCode;
  teamName: string;
  shortName: string;
  fromYear: number;
  toYear: number;
  warFromYear: number;
  timeline: TeamHistorySeason[];
  summary: {
    totalSeasons: number;
    championshipYears: number[];
    postseasonCount: number;
    avgWinRate: number;
    bestSeason: TeamHistorySeason;
    worstSeason: TeamHistorySeason;
  };
  bestTen: FranchiseBestSlot[];
  totalBestTenWar: number;
  warReport?: TeamWarReport;
  generatedAt: string;
}

type Raw = Record<string, any>;

const num = (v: unknown): number => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};
const str = (v: unknown): string => (v == null ? '' : String(v));
const rate = (n: number) => n.toFixed(3).replace(/^0/, '');

export function buildTeamTimelineEntry(
  year: number,
  teamCode: TeamCode,
  seasonTeams: Raw[],
): TeamHistorySeason | null {
  if (!seasonTeams || seasonTeams.length === 0) return null;

  const sortedByWra = [...seasonTeams].sort(
    (a, b) => num(b.wra) - num(a.wra) || num(b.winGameCount) - num(a.winGameCount),
  );
  const idx = sortedByWra.findIndex(
    (r) =>
      findTeam(str(r.teamId), str(r.teamName), str(r.teamShortName))?.code === teamCode,
  );
  if (idx < 0) return null;

  const me = sortedByWra[idx];
  const teamCount = sortedByWra.length;
  const regularRank = idx + 1;
  const finalRank = num(me.ranking) || regularRank;
  const ps = POSTSEASON_BY_YEAR[year];
  const isChampion = ps ? ps.champion === teamCode : finalRank === 1;
  const psCutoff = teamCount >= 10 ? 5 : 4;
  const madePostseason = isChampion || regularRank <= psCutoff;

  return {
    year,
    teamCount,
    regularRank,
    finalRank,
    wins: num(me.winGameCount),
    losses: num(me.loseGameCount),
    draws: num(me.drawnGameCount),
    winRate: Number(num(me.wra).toFixed(3)),
    ops: Number(num(me.offenseOps).toFixed(3)),
    era: Number(num(me.defenseEra).toFixed(2)),
    isChampion,
    madePostseason,
  };
}

/**
 * 구단의 2017~2026 단일 시즌 투·타 기록 풀에서 포지션별 역대 최고 WAR 10인(중복 선수 제외)을 선발한다.
 * 동일 선수가 여러 시즌 높은 WAR를 기록한 경우 그 선수의 커리어 하이 단일 시즌만 대표로 반영한다.
 */
export function selectFranchiseBestTen(
  hitters: FranchiseBestCandidate[],
  pitchers: FranchiseBestCandidate[],
): FranchiseBestSlot[] {
  // 선수별 단일 시즌 커리어 하이만 남긴다 (동일 선수가 2개 슬롯이나 차점까지 독식하지 않도록)
  const dedupeBestSeason = (list: FranchiseBestCandidate[]) => {
    const byPlayer = new Map<string, FranchiseBestCandidate>();
    for (const item of list) {
      const prev = byPlayer.get(item.playerId);
      if (!prev || item.war > prev.war) {
        byPlayer.set(item.playerId, item);
      }
    }
    return [...byPlayer.values()].sort((a, b) => b.war - a.war);
  };

  const bestPitchers = dedupeBestSeason(pitchers);
  const bestHitters = dedupeBestSeason(hitters);

  const byPos = (pos: string) => bestHitters.filter((h) => h.position === pos);

  const usedIds = new Set<string>();
  const pick = (pool: FranchiseBestCandidate[], count: number): FranchiseBestCandidate[] => {
    const out: FranchiseBestCandidate[] = [];
    for (const item of pool) {
      if (out.length >= count) break;
      if (!usedIds.has(item.playerId)) {
        usedIds.add(item.playerId);
        out.push(item);
      }
    }
    return out;
  };

  const slots: FranchiseBestSlot[] = [];

  const pushSingle = (
    slotId: FranchiseSlotId,
    shortLabel: string,
    label: string,
    pool: FranchiseBestCandidate[],
  ) => {
    const picked = pick(pool, 1);
    if (!picked[0]) return;
    slots.push({
      slotId,
      shortLabel,
      label,
      winner: picked[0],
      runnersUp: pool.filter((p) => p.playerId !== picked[0].playerId).slice(0, 3),
    });
  };

  pushSingle('P', '투수 (P)', '프랜차이즈 역대 투수', bestPitchers);
  pushSingle('C', '포수 (C)', '프랜차이즈 역대 포수', byPos('포수'));
  pushSingle('1B', '1루수 (1B)', '프랜차이즈 역대 1루수', byPos('1루수'));
  pushSingle('2B', '2루수 (2B)', '프랜차이즈 역대 2루수', byPos('2루수'));
  pushSingle('3B', '3루수 (3B)', '프랜차이즈 역대 3루수', byPos('3루수'));
  pushSingle('SS', '유격수 (SS)', '프랜차이즈 역대 유격수', byPos('유격수'));

  const ofPool = byPos('외야수');
  const ofWinners = pick(ofPool, 3);
  const ofMeta: Array<[FranchiseSlotId, string, string]> = [
    ['OF1', '외야수 #1', '프랜차이즈 역대 외야수 #1'],
    ['OF2', '외야수 #2', '프랜차이즈 역대 외야수 #2'],
    ['OF3', '외야수 #3', '프랜차이즈 역대 외야수 #3'],
  ];
  ofWinners.forEach((winner, idx) => {
    const [slotId, shortLabel, label] = ofMeta[idx];
    slots.push({
      slotId,
      shortLabel,
      label,
      winner,
      runnersUp: ofPool.filter((p) => !ofWinners.some((w) => w.playerId === p.playerId)).slice(0, 3),
    });
  });

  // 지명타자(DH): 전문 지명타자 우선, 없을 경우 미선발 타자 중 최고 단일 시즌 WAR 보충
  const primaryDh = byPos('지명타자').filter((h) => !usedIds.has(h.playerId));
  const fallbackDh = bestHitters.filter((h) => !usedIds.has(h.playerId) && h.position !== '지명타자');
  const dhPool = [...primaryDh, ...fallbackDh];
  pushSingle('DH', '지명타자 (DH)', '프랜차이즈 역대 지명타자', dhPool);

  return slots;
}

// 19개년 전체 팀 순위표 캐시 (구단 전환 시 재사용)
let teamStandingsCache: { byYear: Map<number, Raw[]>; expiresAt: number } | null = null;
const historyByTeamCache = new Map<TeamCode, { data: TeamFranchiseHistory; expiresAt: number }>();
const CACHE_TTL_MS = 1000 * 60 * 30;

async function getAllYearTeamStandings(latestYear: number): Promise<Map<number, Raw[]>> {
  if (teamStandingsCache && Date.now() < teamStandingsCache.expiresAt) {
    return teamStandingsCache.byYear;
  }
  const years: number[] = [];
  for (let y = FIRST_SEASON; y <= latestYear; y += 1) years.push(y);

  const entries = await Promise.all(
    years.map(async (y) => {
      const revalidate = y >= latestYear ? REVALIDATE.season : REVALIDATE.archived;
      const json = await fetchNaverJson(
        `https://api-gw.sports.naver.com/statistics/categories/kbo/seasons/${y}/teams`,
        { revalidate },
      ).catch(() => null);
      return [y, (json?.result?.seasonTeamStats ?? []) as Raw[]] as const;
    }),
  );

  const byYear = new Map<number, Raw[]>(entries);
  teamStandingsCache = { byYear, expiresAt: Date.now() + CACHE_TTL_MS };
  return byYear;
}

export async function fetchTeamFranchiseHistory(
  teamCode: TeamCode,
): Promise<TeamFranchiseHistory | null> {
  const latestYear = new Date().getFullYear();
  if (latestYear <= SNAPSHOT_MAX_YEAR) {
    const snap = getTeamHistorySnapshot(teamCode);
    if (snap) {
      return {
        ...snap,
        warReport: buildTeamWarReport(teamCode),
      };
    }
  }

  const cached = historyByTeamCache.get(teamCode);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  const naverCode = naverCodeOf(teamCode);
  if (!naverCode) return null;

  const standingsByYear = await getAllYearTeamStandings(latestYear);

  const timeline: TeamHistorySeason[] = [];
  for (let y = FIRST_SEASON; y <= latestYear; y += 1) {
    const entry = buildTeamTimelineEntry(y, teamCode, standingsByYear.get(y) ?? []);
    if (entry) timeline.push(entry);
  }
  if (timeline.length === 0) return null;

  // 2017~2026 구단 소속 선수 기록(공식 WAR 제공 10시즌)을 병렬 수집
  const warYears: number[] = [];
  for (let y = Math.max(ADVANCED_FROM, timeline[0].year); y <= latestYear; y += 1) {
    warYears.push(y);
  }

  const playerJobs = await Promise.all(
    warYears.map(async (y) => {
      const revalidate = y >= latestYear ? REVALIDATE.season : REVALIDATE.archived;
      const [hJson, pJson] = await Promise.all([
        fetchNaverJson(
          `https://api-gw.sports.naver.com/statistics/categories/kbo/seasons/${y}/players?playerType=HITTER&teamCode=${naverCode}&pageSize=500`,
          { revalidate },
        ).catch(() => null),
        fetchNaverJson(
          `https://api-gw.sports.naver.com/statistics/categories/kbo/seasons/${y}/players?playerType=PITCHER&teamCode=${naverCode}&pageSize=500`,
          { revalidate },
        ).catch(() => null),
      ]);
      return {
        year: y,
        hitters: (hJson?.result?.seasonPlayerStats ?? []) as Raw[],
        pitchers: (pJson?.result?.seasonPlayerStats ?? []) as Raw[],
      };
    }),
  );

  const hitterCands: FranchiseBestCandidate[] = [];
  const pitcherCands: FranchiseBestCandidate[] = [];

  for (const job of playerJobs) {
    for (const h of job.hitters) {
      const war = Number(num(h.hitterWar).toFixed(2));
      if (war <= 0) continue;
      const name = str(h.playerName);
      hitterCands.push({
        playerId: str(h.playerId),
        name,
        year: job.year,
        position: resolveHitterPosition(name, h.profile, job.year, str(h.playerId)),
        playerType: 'HITTER',
        war,
        headlineStat: `WAR ${war.toFixed(2)}`,
        subStat: `타율 ${rate(num(h.hitterHra))} · ${num(h.hitterHr)}홈런 · ${num(h.hitterRbi)}타점 · OPS ${rate(num(h.hitterOps))}`,
      });
    }
    for (const p of job.pitchers) {
      const war = Number(num(p.pitcherWar).toFixed(2));
      if (war <= 0) continue;
      pitcherCands.push({
        playerId: str(p.playerId),
        name: str(p.playerName),
        year: job.year,
        position: '투수',
        playerType: 'PITCHER',
        war,
        headlineStat: `WAR ${war.toFixed(2)}`,
        subStat: `${num(p.pitcherWin)}승 ${num(p.pitcherLose)}패 · ERA ${num(p.pitcherEra).toFixed(2)} · ${num(p.pitcherKk)}K`,
      });
    }
  }

  const bestTen = selectFranchiseBestTen(hitterCands, pitcherCands);
  const totalBestTenWar = Number(
    bestTen.reduce((sum, s) => sum + s.winner.war, 0).toFixed(2),
  );

  const championshipYears = timeline.filter((s) => s.isChampion).map((s) => s.year);
  const postseasonCount = timeline.filter((s) => s.madePostseason).length;
  const avgWinRate = Number(
    (timeline.reduce((sum, s) => sum + s.winRate, 0) / timeline.length).toFixed(3),
  );
  const bestSeason = [...timeline].sort(
    (a, b) => b.winRate - a.winRate || a.finalRank - b.finalRank,
  )[0];
  const worstSeason = [...timeline].sort(
    (a, b) => a.winRate - b.winRate || b.regularRank - a.regularRank,
  )[0];

  const asset = TEAM_ASSETS[teamCode];
  const report: TeamFranchiseHistory = {
    teamCode,
    teamName: asset.name,
    shortName: asset.shortName,
    fromYear: timeline[0].year,
    toYear: timeline[timeline.length - 1].year,
    warFromYear: warYears[0] ?? ADVANCED_FROM,
    timeline,
    summary: {
      totalSeasons: timeline.length,
      championshipYears,
      postseasonCount,
      avgWinRate,
      bestSeason,
      worstSeason,
    },
    bestTen,
    totalBestTenWar,
    warReport: buildTeamWarReport(teamCode),
    generatedAt: new Date().toISOString(),
  };

  historyByTeamCache.set(teamCode, { data: report, expiresAt: Date.now() + CACHE_TTL_MS });
  return report;
}
