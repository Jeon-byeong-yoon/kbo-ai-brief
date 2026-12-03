import { fetchNaverJson, REVALIDATE } from '@/lib/naver';
import { getLeagueTrendsSnapshot, SNAPSHOT_MAX_YEAR } from '@/lib/snapshots';
import { FIRST_SEASON } from '@/types/season';

export type LeagueEnvironmentLabel =
  | '극심한 타고투저'
  | '타고투저'
  | '투타 균형'
  | '투고타저';

export interface RawSeasonTeamRow {
  teamId?: string;
  teamName?: string;
  teamShortName?: string;
  gameCount?: number;
  winGameCount?: number;
  loseGameCount?: number;
  drawnGameCount?: number;
  wra?: number;
  offenseHra?: number;
  offenseOps?: number;
  offenseHr?: number;
  offenseRun?: number;
  offenseSb?: number;
  defenseEra?: number;
  defenseWhip?: number;
  defenseKk?: number;
}

export interface LeagueSeasonTrend {
  year: number;
  teamCount: number;
  /** 정규시즌 리그 전체 경기 수 (양 팀 경기 합 / 2) */
  leagueGames: number;
  /** 리그 평균 타율 */
  avg: number;
  /** 리그 평균 OPS */
  ops: number;
  /** 리그 평균자책점 (ERA) */
  era: number;
  /** 리그 평균 WHIP */
  whip: number;
  /** 경기당 양 팀 합산 득점 (R/G) */
  runsPerGame: number;
  /** 경기당 양 팀 합산 홈런 (HR/G) */
  hrPerGame: number;
  /** 경기당 양 팀 합산 도루 (SB/G) */
  stealsPerGame: number;
  /** 경기당 양 팀 합산 탈삼진 (K/G) */
  strikeoutsPerGame: number;
  /** 정규 1위 승률 - 최하위 승률 (전력 격차 · 낮을수록 평준화) */
  paritySpread: number;
  topTeamShortName: string;
  topWinRate: number;
  bottomTeamShortName: string;
  bottomWinRate: number;
  environment: LeagueEnvironmentLabel;
}

export interface LeagueEraSummary {
  id: 'CLASSIC_8_9' | 'JUICED_BALL' | 'DEAD_BALL' | 'ABS_ERA';
  title: string;
  periodLabel: string;
  fromYear: number;
  toYear: number;
  description: string;
  seasonCount: number;
  avgRunsPerGame: number;
  avgHrPerGame: number;
  avgOps: number;
  avgEra: number;
  avgStrikeoutsPerGame: number;
  avgStealsPerGame: number;
  avgParitySpread: number;
}

export interface LeagueInflectionPoint {
  year: number;
  shortLabel: string;
  title: string;
  detail: string;
}

export interface LeagueTrendsReport {
  fromYear: number;
  toYear: number;
  seasons: LeagueSeasonTrend[];
  eras: LeagueEraSummary[];
  inflections: LeagueInflectionPoint[];
  extremes: {
    highestScoring: LeagueSeasonTrend;
    lowestScoring: LeagueSeasonTrend;
    highestHr: LeagueSeasonTrend;
    highestStrikeout: LeagueSeasonTrend;
    tightestParity: LeagueSeasonTrend;
  };
  generatedAt: string;
}

const num = (v: unknown): number => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};

const round = (v: number, digits = 2): number => Number(v.toFixed(digits));

export const LEAGUE_INFLECTIONS: readonly LeagueInflectionPoint[] = [
  {
    year: 2012,
    shortLabel: '투고타저 저점',
    title: '2012년 · 최근 19년 최강 투고타저',
    detail: '리그 평균 ERA 3.82 · OPS .698 · 경기당 8.23득점으로 2008년 이후 가장 투수가 강했던 시즌',
  },
  {
    year: 2014,
    shortLabel: '타고투저 개막',
    title: '2014년 · 극심한 타고투저 시대 시작',
    detail: '스트라이크존 변화·공인구 반발력 상승으로 리그 평균 ERA 5.22 · OPS .807 급등',
  },
  {
    year: 2018,
    shortLabel: '홈런 정점',
    title: '2018년 · 경기당 홈런 역대 정점 (2.44개)',
    detail: '10개 구단 합산 1,756홈런(경기당 2.44개)으로 KBO 역사상 최고 홈런 폭발 시즌',
  },
  {
    year: 2019,
    shortLabel: '공인구 하향',
    title: '2019년 · KBO 공인구 반발계수 하향 조정',
    detail: '반발계수 하향 직후 경기당 득점이 11.10 → 9.09(-2.01), 홈런이 2.44 → 1.41(-42%) 급감',
  },
  {
    year: 2024,
    shortLabel: 'ABS 도입',
    title: '2024년 · 세계 최초 1군 ABS(자동 투구 판정) 도입',
    detail: '일관된 하이존 판정 및 구속 상승과 맞물려 경기당 탈삼진이 15개 돌파(2024~2026 3년 연속 최고치)',
  },
];

const ERA_DEFS: ReadonlyArray<{
  id: LeagueEraSummary['id'];
  title: string;
  periodLabel: string;
  fromYear: number;
  toYear: number;
  description: string;
}> = [
  {
    id: 'CLASSIC_8_9',
    title: '8~9구단 밸런스기',
    periodLabel: '2008 ~ 2013',
    fromYear: 2008,
    toYear: 2013,
    description: '8구단 체제에서 NC 창단(2013)까지 투타 균형과 빠른 기동력(경기당 약 2도루)이 두드러진 시기',
  },
  {
    id: 'JUICED_BALL',
    title: '극심한 타고투저 시대',
    periodLabel: '2014 ~ 2018',
    fromYear: 2014,
    toYear: 2018,
    description: '10구단 체제 안착과 함께 리그 평균 OPS .800·ERA 5.00을 넘나든 전례 없는 타격 폭발기',
  },
  {
    id: 'DEAD_BALL',
    title: '공인구 하향 · 투고타저 전환기',
    periodLabel: '2019 ~ 2023',
    fromYear: 2019,
    toYear: 2023,
    description: '2019년 공인구 반발계수 하향으로 홈런·득점이 대폭 억제되며 투수 친화 환경으로 재편된 시기',
  },
  {
    id: 'ABS_ERA',
    title: 'ABS 도입 · 탈삼진 급증 시대',
    periodLabel: '2024 ~ 2026',
    fromYear: 2024,
    toYear: 2026,
    description: '세계 최초 1군 ABS 도입과 파이어볼러 전성시대가 맞물려 경기당 탈삼진이 15개 이상으로 치솟은 최신 흐름',
  },
];

/**
 * 경기당 양 팀 합산 득점과 리그 OPS·ERA를 종합해 해당 시즌의 투타 환경을 분류한다.
 */
export function classifyLeagueEnvironment(
  runsPerGame: number,
  ops: number,
  era: number,
): LeagueEnvironmentLabel {
  if (runsPerGame >= 10.6 || (ops >= 0.785 && era >= 4.85)) {
    return '극심한 타고투저';
  }
  if (runsPerGame >= 9.95 || ops >= 0.755) {
    return '타고투저';
  }
  if (runsPerGame <= 9.25 || (ops <= 0.722 && era <= 4.18)) {
    return '투고타저';
  }
  return '투타 균형';
}

/**
 * 한 시즌의 구단별 팀 기록 배열로부터 리그 전체 평균 지표를 집계한다.
 */
export function aggregateSeasonTrend(
  year: number,
  rows: RawSeasonTeamRow[],
): LeagueSeasonTrend | null {
  if (!rows || rows.length === 0) return null;

  const n = rows.length;
  const totalTeamGames = rows.reduce((s, r) => s + num(r.gameCount), 0);
  const leagueGames = Math.max(1, Math.round(totalTeamGames / 2));

  const totalRuns = rows.reduce((s, r) => s + num(r.offenseRun), 0);
  const totalHr = rows.reduce((s, r) => s + num(r.offenseHr), 0);
  const totalSb = rows.reduce((s, r) => s + num(r.offenseSb), 0);
  const totalK = rows.reduce((s, r) => s + num(r.defenseKk), 0);

  const avg = round(rows.reduce((s, r) => s + num(r.offenseHra), 0) / n, 3);
  const ops = round(rows.reduce((s, r) => s + num(r.offenseOps), 0) / n, 3);
  const era = round(rows.reduce((s, r) => s + num(r.defenseEra), 0) / n, 2);
  const whip = round(rows.reduce((s, r) => s + num(r.defenseWhip), 0) / n, 2);

  const runsPerGame = round(totalRuns / leagueGames, 2);
  const hrPerGame = round(totalHr / leagueGames, 2);
  const stealsPerGame = round(totalSb / leagueGames, 2);
  const strikeoutsPerGame = round(totalK / leagueGames, 2);

  const byWra = [...rows].sort((a, b) => num(b.wra) - num(a.wra));
  const top = byWra[0];
  const bottom = byWra[byWra.length - 1];
  const topWinRate = round(num(top?.wra), 3);
  const bottomWinRate = round(num(bottom?.wra), 3);
  const paritySpread = round(Math.max(0, topWinRate - bottomWinRate), 3);

  return {
    year,
    teamCount: n,
    leagueGames,
    avg,
    ops,
    era,
    whip,
    runsPerGame,
    hrPerGame,
    stealsPerGame,
    strikeoutsPerGame,
    paritySpread,
    topTeamShortName: String(top?.teamShortName || top?.teamName || ''),
    topWinRate,
    bottomTeamShortName: String(bottom?.teamShortName || bottom?.teamName || ''),
    bottomWinRate,
    environment: classifyLeagueEnvironment(runsPerGame, ops, era),
  };
}

/**
 * 연도별 트렌드 배열로부터 4대 시대별 평균 요약과 역대 극값 시즌을 산출한다.
 */
export function buildLeagueTrendsReport(
  seasonsInput: LeagueSeasonTrend[],
): LeagueTrendsReport | null {
  const seasons = [...seasonsInput].sort((a, b) => a.year - b.year);
  if (seasons.length === 0) return null;

  const mean = (arr: LeagueSeasonTrend[], fn: (s: LeagueSeasonTrend) => number, digits: number) =>
    arr.length > 0 ? round(arr.reduce((sum, s) => sum + fn(s), 0) / arr.length, digits) : 0;

  const eras: LeagueEraSummary[] = ERA_DEFS.map((def) => {
    const slice = seasons.filter((s) => s.year >= def.fromYear && s.year <= def.toYear);
    return {
      ...def,
      seasonCount: slice.length,
      avgRunsPerGame: mean(slice, (s) => s.runsPerGame, 2),
      avgHrPerGame: mean(slice, (s) => s.hrPerGame, 2),
      avgOps: mean(slice, (s) => s.ops, 3),
      avgEra: mean(slice, (s) => s.era, 2),
      avgStrikeoutsPerGame: mean(slice, (s) => s.strikeoutsPerGame, 2),
      avgStealsPerGame: mean(slice, (s) => s.stealsPerGame, 2),
      avgParitySpread: mean(slice, (s) => s.paritySpread, 3),
    };
  }).filter((e) => e.seasonCount > 0);

  const highestScoring = [...seasons].sort((a, b) => b.runsPerGame - a.runsPerGame)[0];
  const lowestScoring = [...seasons].sort((a, b) => a.runsPerGame - b.runsPerGame)[0];
  const highestHr = [...seasons].sort((a, b) => b.hrPerGame - a.hrPerGame)[0];
  const highestStrikeout = [...seasons].sort(
    (a, b) => b.strikeoutsPerGame - a.strikeoutsPerGame,
  )[0];
  const tightestParity = [...seasons].sort((a, b) => a.paritySpread - b.paritySpread)[0];

  const minY = seasons[0].year;
  const maxY = seasons[seasons.length - 1].year;

  return {
    fromYear: minY,
    toYear: maxY,
    seasons,
    eras,
    inflections: LEAGUE_INFLECTIONS.filter((m) => m.year >= minY && m.year <= maxY),
    extremes: {
      highestScoring,
      lowestScoring,
      highestHr,
      highestStrikeout,
      tightestParity,
    },
    generatedAt: new Date().toISOString(),
  };
}

let cachedReport: { data: LeagueTrendsReport; expiresAt: number } | null = null;
const CACHE_TTL_MS = 1000 * 60 * 30; // 30분 메모리 캐시

export async function fetchLeagueTrends(): Promise<LeagueTrendsReport | null> {
  const latestYear = new Date().getFullYear();
  if (latestYear <= SNAPSHOT_MAX_YEAR) {
    return getLeagueTrendsSnapshot();
  }

  if (cachedReport && Date.now() < cachedReport.expiresAt) {
    return cachedReport.data;
  }

  const years: number[] = [];
  for (let y = FIRST_SEASON; y <= latestYear; y += 1) {
    years.push(y);
  }

  const results = await Promise.all(
    years.map(async (year) => {
      const revalidate = year >= latestYear ? REVALIDATE.season : REVALIDATE.archived;
      const json = await fetchNaverJson(
        `https://api-gw.sports.naver.com/statistics/categories/kbo/seasons/${year}/teams`,
        { revalidate },
      ).catch(() => null);
      const rows = (json?.result?.seasonTeamStats ?? []) as RawSeasonTeamRow[];
      return aggregateSeasonTrend(year, rows);
    }),
  );

  const valid = results.filter((r): r is LeagueSeasonTrend => r !== null);
  const report = buildLeagueTrendsReport(valid);
  if (report && report.seasons.length >= years.length - 1) {
    cachedReport = { data: report, expiresAt: Date.now() + CACHE_TTL_MS };
    return report;
  }
  return report ?? getLeagueTrendsSnapshot();
}
