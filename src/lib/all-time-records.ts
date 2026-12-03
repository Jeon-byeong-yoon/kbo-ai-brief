import { fetchNaverJson, REVALIDATE } from '@/lib/naver';
import { inningsToOuts, outsToInnings } from '@/lib/player-career';
import { getAllTimeRecordsSnapshot, SNAPSHOT_MAX_YEAR } from '@/lib/snapshots';
import { findTeam } from '@/lib/team-assets';
import { ADVANCED_FROM, CAREER_FROM } from '@/types/player-career';

export type AllTimeCategoryId =
  | 'HITTER_HITS'
  | 'HITTER_HR'
  | 'HITTER_RBI'
  | 'HITTER_SB'
  | 'HITTER_WAR'
  | 'PITCHER_WINS'
  | 'PITCHER_SO'
  | 'PITCHER_SAVES'
  | 'PITCHER_HOLDS'
  | 'PITCHER_INNINGS'
  | 'PITCHER_WAR';

export interface CareerHitterAggregate {
  playerId: string;
  name: string;
  teamCode: string;
  teamName: string;
  teamShortName: string;
  firstYear: number;
  lastYear: number;
  seasons: number;
  isActive: boolean;
  games: number;
  atBats: number;
  hits: number;
  homeRuns: number;
  rbi: number;
  runs: number;
  steals: number;
  walks: number;
  war: number;
  hasWar: boolean;
  avg: number;
  lastSeasonHits: number;
  lastSeasonHr: number;
  lastSeasonRbi: number;
  lastSeasonSb: number;
}

export interface CareerPitcherAggregate {
  playerId: string;
  name: string;
  teamCode: string;
  teamName: string;
  teamShortName: string;
  firstYear: number;
  lastYear: number;
  seasons: number;
  isActive: boolean;
  games: number;
  wins: number;
  losses: number;
  saves: number;
  holds: number;
  outs: number;
  strikeouts: number;
  earnedRuns: number;
  era: number;
  war: number;
  hasWar: boolean;
  lastSeasonWins: number;
  lastSeasonSo: number;
  lastSeasonSaves: number;
  lastSeasonHolds: number;
  lastSeasonOuts: number;
}

export interface AllTimeLeaderEntry {
  rank: number;
  playerId: string;
  name: string;
  playerType: 'HITTER' | 'PITCHER';
  teamCode: string;
  teamName: string;
  teamShortName: string;
  isActive: boolean;
  firstYear: number;
  lastYear: number;
  seasons: number;
  value: number;
  formattedValue: string;
  subStat: string;
}

export interface AllTimeLeaderboard {
  id: AllTimeCategoryId;
  group: 'HITTER' | 'PITCHER';
  label: string;
  shortLabel: string;
  unit: string;
  description: string;
  isWarMetric: boolean;
  leaders: AllTimeLeaderEntry[];
  activeLeaders: AllTimeLeaderEntry[];
}

export interface MilestoneCountdownItem {
  id: string;
  playerId: string;
  name: string;
  playerType: 'HITTER' | 'PITCHER';
  teamCode: string;
  teamName: string;
  teamShortName: string;
  metricKey: string;
  metricLabel: string;
  milestoneLabel: string;
  unit: string;
  current: number;
  target: number;
  remaining: number;
  progressPct: number;
  lastSeasonValue: number;
  likelyNextSeason: boolean;
  prestigeScore: number;
  seasons: number;
  firstYear: number;
}

export interface AllTimeRecordsReport {
  fromYear: number;
  toYear: number;
  warFromYear: number;
  kboEnrichedCount: number;
  totalHittersIndexed: number;
  totalPitchersIndexed: number;
  activePlayerCount: number;
  leaderboards: AllTimeLeaderboard[];
  milestones: MilestoneCountdownItem[];
  generatedAt: string;
}

export interface KboOfficialHitterTotal {
  firstYear: number;
  lastYear: number;
  seasons: number;
  games: number;
  atBats: number;
  runs: number;
  hits: number;
  homeRuns: number;
  rbi: number;
  steals: number;
  walks: number;
  avg: number;
}

export interface KboOfficialPitcherTotal {
  firstYear: number;
  lastYear: number;
  seasons: number;
  games: number;
  wins: number;
  losses: number;
  saves: number;
  holds: number;
  outs: number;
  strikeouts: number;
  earnedRuns: number;
  era: number;
}

type Raw = Record<string, any>;

const num = (v: unknown): number => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  const cleaned = String(v ?? '').replace(/,/g, '').trim();
  if (!cleaned || cleaned === '-') return 0;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
};

const str = (v: unknown): string => (v == null ? '' : String(v));

/**
 * KBO 선수 등록번호 규칙상 2007년 이전 데뷔(등록) 가능성이 있는 ID인지 판별한다.
 * - 1980~1990년대 등록: 8xxxx, 9xxxx
 * - 2000~2006년 등록: 70xxx ~ 76xxx
 * - 2007년 이후 등록: 77xxx ~ 79xxx, 6xxxx, 5xxxx
 */
export function isPre2007KboId(playerId: string): boolean {
  const id = Number(playerId);
  if (!Number.isInteger(id)) return false;
  return (id >= 70000 && id < 77000) || (id >= 80000 && id <= 99999);
}

/**
 * KBO 공식 홈페이지 선수 통산 페이지(HitterDetail/Total.aspx) HTML에서 공식 통산 행과 활동 연도를 파싱한다.
 */
export function parseKboHitterTotalHtml(html: string): KboOfficialHitterTotal | null {
  const trMatches = [...html.matchAll(/<tr[^>]*>[\s\S]*?<\/tr>/gi)];
  const rows = trMatches.map((m) =>
    [...m[0].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) =>
      c[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(),
    ),
  );

  const headerRow = rows.find((r) => r[0] === '연도' && r.includes('H') && r.includes('HR'));
  const totalRow = rows.find((r) => r[0] === '통산');
  if (!headerRow || !totalRow) return null;

  const yearRows = rows.filter((r) => /^\d{4}$/.test(r[0] ?? ''));
  if (yearRows.length === 0) return null;

  // 연도 행에는 팀명 컬럼이 있지만 통산 행에는 팀명 컬럼이 합쳐져(colspan=2) 1칸 앞당겨져 있다.
  const idx = (col: string) => {
    const rawIdx = headerRow.indexOf(col);
    if (rawIdx < 0) return -1;
    const offset = headerRow.length - totalRow.length;
    return rawIdx - offset;
  };

  const get = (col: string) => {
    const i = idx(col);
    return i >= 0 && i < totalRow.length ? num(totalRow[i]) : 0;
  };

  const years = yearRows.map((r) => Number(r[0])).filter(Number.isFinite);
  const uniqueYears = [...new Set(years)].sort((a, b) => a - b);

  const atBats = get('AB');
  const hits = get('H');
  const avg = get('AVG') || (atBats > 0 ? hits / atBats : 0);

  return {
    firstYear: uniqueYears[0],
    lastYear: uniqueYears[uniqueYears.length - 1],
    seasons: uniqueYears.length,
    games: get('G'),
    atBats,
    runs: get('R'),
    hits,
    homeRuns: get('HR'),
    rbi: get('RBI'),
    steals: get('SB'),
    walks: get('BB'),
    avg,
  };
}

/**
 * KBO 공식 홈페이지 투수 통산 페이지(PitcherDetail/Total.aspx) HTML에서 공식 통산 행과 활동 연도를 파싱한다.
 */
export function parseKboPitcherTotalHtml(html: string): KboOfficialPitcherTotal | null {
  const trMatches = [...html.matchAll(/<tr[^>]*>[\s\S]*?<\/tr>/gi)];
  const rows = trMatches.map((m) =>
    [...m[0].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) =>
      c[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(),
    ),
  );

  const headerRow = rows.find((r) => r[0] === '연도' && r.includes('ERA') && r.includes('IP'));
  const totalRow = rows.find((r) => r[0] === '통산');
  if (!headerRow || !totalRow) return null;

  const yearRows = rows.filter((r) => /^\d{4}$/.test(r[0] ?? ''));
  if (yearRows.length === 0) return null;

  const idx = (col: string) => {
    const rawIdx = headerRow.indexOf(col);
    if (rawIdx < 0) return -1;
    const offset = headerRow.length - totalRow.length;
    return rawIdx - offset;
  };

  const getStr = (col: string) => {
    const i = idx(col);
    return i >= 0 && i < totalRow.length ? totalRow[i] : '';
  };

  const get = (col: string) => num(getStr(col));

  const years = yearRows.map((r) => Number(r[0])).filter(Number.isFinite);
  const uniqueYears = [...new Set(years)].sort((a, b) => a - b);

  const outs = inningsToOuts(getStr('IP'));
  const earnedRuns = get('ER');
  const ip = outs / 3;
  const era = get('ERA') || (ip > 0 ? (earnedRuns * 9) / ip : 0);

  return {
    firstYear: uniqueYears[0],
    lastYear: uniqueYears[uniqueYears.length - 1],
    seasons: uniqueYears.length,
    games: get('G'),
    wins: get('W'),
    losses: get('L'),
    saves: get('SV'),
    holds: get('HLD'),
    outs,
    strikeouts: get('SO'),
    earnedRuns,
    era,
  };
}

function resolveTeam(r: Raw): { code: string; name: string; short: string } {
  const directShort = str(r.teamShortName || r.teamName);
  const directName = str(r.teamName || r.teamShortName);
  let profile: Raw = {};
  if (!directShort) {
    try {
      profile = JSON.parse(str(r.profile || '{}'));
    } catch {
      profile = {};
    }
  }
  const asset = findTeam(
    directShort,
    directName,
    str(profile.teamCode),
    str(profile.teamName),
  );
  if (asset) {
    return { code: asset.code, name: asset.name, short: asset.shortName };
  }
  const fallback = directName || str(profile.teamName);
  return { code: '', name: fallback, short: directShort || fallback };
}

export function aggregateCareerTotals(
  hitterSeasonRows: Array<{ year: number; rows: Raw[] }>,
  pitcherSeasonRows: Array<{ year: number; rows: Raw[] }>,
  latestYear: number,
): { hitters: CareerHitterAggregate[]; pitchers: CareerPitcherAggregate[] } {
  const hitterMap = new Map<
    string,
    CareerHitterAggregate & { seenYears: Set<number> }
  >();

  for (const { year, rows } of hitterSeasonRows) {
    for (const r of rows) {
      const playerId = str(r.playerId);
      if (!playerId) continue;

      const games = num(r.hitterGameCount);
      const ab = num(r.hitterAb);
      const hits = num(r.hitterHit);
      const hr = num(r.hitterHr);
      const rbi = num(r.hitterRbi);
      const runs = num(r.hitterRun);
      const sb = num(r.hitterSb);
      const bb = num(r.hitterBb);
      const rawWar = year >= ADVANCED_FROM ? num(r.hitterWar) : 0;
      const hasYearWar = year >= ADVANCED_FROM && rawWar !== 0;

      const team = resolveTeam(r);
      const existing = hitterMap.get(playerId);

      if (!existing) {
        hitterMap.set(playerId, {
          playerId,
          name: str(r.playerName),
          teamCode: team.code,
          teamName: team.name,
          teamShortName: team.short,
          firstYear: year,
          lastYear: year,
          seasons: 1,
          isActive: year >= latestYear,
          games,
          atBats: ab,
          hits,
          homeRuns: hr,
          rbi,
          runs,
          steals: sb,
          walks: bb,
          war: hasYearWar ? rawWar : 0,
          hasWar: hasYearWar,
          avg: ab > 0 ? hits / ab : 0,
          lastSeasonHits: year === latestYear ? hits : 0,
          lastSeasonHr: year === latestYear ? hr : 0,
          lastSeasonRbi: year === latestYear ? rbi : 0,
          lastSeasonSb: year === latestYear ? sb : 0,
          seenYears: new Set([year]),
        });
        continue;
      }

      if (existing.seenYears.has(year)) continue;
      existing.seenYears.add(year);

      existing.seasons += 1;
      if (year < existing.firstYear) existing.firstYear = year;
      if (year >= existing.lastYear) {
        existing.lastYear = year;
        existing.name = str(r.playerName) || existing.name;
        if (team.name) {
          existing.teamCode = team.code;
          existing.teamName = team.name;
          existing.teamShortName = team.short;
        }
      }
      if (year >= latestYear) {
        existing.isActive = true;
        existing.lastSeasonHits = hits;
        existing.lastSeasonHr = hr;
        existing.lastSeasonRbi = rbi;
        existing.lastSeasonSb = sb;
      }

      existing.games += games;
      existing.atBats += ab;
      existing.hits += hits;
      existing.homeRuns += hr;
      existing.rbi += rbi;
      existing.runs += runs;
      existing.steals += sb;
      existing.walks += bb;
      if (hasYearWar) {
        existing.war += rawWar;
        existing.hasWar = true;
      }
      existing.avg = existing.atBats > 0 ? existing.hits / existing.atBats : 0;
    }
  }

  const pitcherMap = new Map<
    string,
    CareerPitcherAggregate & { seenYears: Set<number> }
  >();

  for (const { year, rows } of pitcherSeasonRows) {
    for (const r of rows) {
      const playerId = str(r.playerId);
      if (!playerId) continue;

      const games = num(r.pitcherGameCount);
      const wins = num(r.pitcherWin);
      const losses = num(r.pitcherLose);
      const saves = num(r.pitcherSave);
      const holds = num(r.pitcherHold);
      const outs = inningsToOuts(r.pitcherInning);
      const so = num(r.pitcherKk);
      const er = num(r.pitcherEr);
      const rawWar = year >= ADVANCED_FROM ? num(r.pitcherWar) : 0;
      const hasYearWar = year >= ADVANCED_FROM && rawWar !== 0;

      const team = resolveTeam(r);
      const existing = pitcherMap.get(playerId);

      if (!existing) {
        const ip = outs / 3;
        pitcherMap.set(playerId, {
          playerId,
          name: str(r.playerName),
          teamCode: team.code,
          teamName: team.name,
          teamShortName: team.short,
          firstYear: year,
          lastYear: year,
          seasons: 1,
          isActive: year >= latestYear,
          games,
          wins,
          losses,
          saves,
          holds,
          outs,
          strikeouts: so,
          earnedRuns: er,
          era: ip > 0 ? (er * 9) / ip : 0,
          war: hasYearWar ? rawWar : 0,
          hasWar: hasYearWar,
          lastSeasonWins: year === latestYear ? wins : 0,
          lastSeasonSo: year === latestYear ? so : 0,
          lastSeasonSaves: year === latestYear ? saves : 0,
          lastSeasonHolds: year === latestYear ? holds : 0,
          lastSeasonOuts: year === latestYear ? outs : 0,
          seenYears: new Set([year]),
        });
        continue;
      }

      if (existing.seenYears.has(year)) continue;
      existing.seenYears.add(year);

      existing.seasons += 1;
      if (year < existing.firstYear) existing.firstYear = year;
      if (year >= existing.lastYear) {
        existing.lastYear = year;
        existing.name = str(r.playerName) || existing.name;
        if (team.name) {
          existing.teamCode = team.code;
          existing.teamName = team.name;
          existing.teamShortName = team.short;
        }
      }
      if (year >= latestYear) {
        existing.isActive = true;
        existing.lastSeasonWins = wins;
        existing.lastSeasonSo = so;
        existing.lastSeasonSaves = saves;
        existing.lastSeasonHolds = holds;
        existing.lastSeasonOuts = outs;
      }

      existing.games += games;
      existing.wins += wins;
      existing.losses += losses;
      existing.saves += saves;
      existing.holds += holds;
      existing.outs += outs;
      existing.strikeouts += so;
      existing.earnedRuns += er;
      const ip = existing.outs / 3;
      existing.era = ip > 0 ? (existing.earnedRuns * 9) / ip : 0;
      if (hasYearWar) {
        existing.war += rawWar;
        existing.hasWar = true;
      }
    }
  }

  const hitters: CareerHitterAggregate[] = [...hitterMap.values()].map(
    ({ seenYears: _, ...rest }) => ({
      ...rest,
      war: Number(rest.war.toFixed(2)),
    }),
  );

  const pitchers: CareerPitcherAggregate[] = [...pitcherMap.values()].map(
    ({ seenYears: _, ...rest }) => ({
      ...rest,
      war: Number(rest.war.toFixed(2)),
    }),
  );

  return { hitters, pitchers };
}

async function fetchKboOfficialHitterTotal(
  playerId: string,
): Promise<KboOfficialHitterTotal | null> {
  try {
    const res = await fetch(
      `https://www.koreabaseball.com/Record/Player/HitterDetail/Total.aspx?playerId=${playerId}`,
      {
        cache: 'no-store',
        signal: AbortSignal.timeout(3500),
        headers: { 'User-Agent': 'Mozilla/5.0' },
      },
    );
    if (!res.ok) return null;
    const html = await res.text();
    return parseKboHitterTotalHtml(html);
  } catch {
    return null;
  }
}

async function fetchKboOfficialPitcherTotal(
  playerId: string,
): Promise<KboOfficialPitcherTotal | null> {
  try {
    const res = await fetch(
      `https://www.koreabaseball.com/Record/Player/PitcherDetail/Total.aspx?playerId=${playerId}`,
      {
        cache: 'no-store',
        signal: AbortSignal.timeout(3500),
        headers: { 'User-Agent': 'Mozilla/5.0' },
      },
    );
    if (!res.ok) return null;
    const html = await res.text();
    return parseKboPitcherTotalHtml(html);
  } catch {
    return null;
  }
}

/**
 * 2007~2011년 사이 은퇴해 2007년 이후 기록은 적지만 KBO 통산 Top 20권인 레전드 ID들.
 * 수치 자체는 하드코딩하지 않고 KBO 공식 기록실(Total.aspx)에서 실시간 조회한다.
 */
const EARLY_RETIRED_PRE2007_HITTER_IDS = new Set([
  '93410', // 양준혁
  '91511', // 전준호
  '93607', // 이종범
  '95208', // 정수근
  '95436', // 이승엽
  '94204', // 심정수
  '95549', // 마해영
  '96362', // 박재홍
  '92809', // 박경완
  '96761', // 송지만
  '97109', // 이병규
  '96610', // 장성호
  '94629', // 이호준
  '98218', // 김동주
  '94107', // 김재현
  '99222', // 홍성흔
  '99606', // 정성훈
  '99810', // 이진영
  '72133', // 박용택
  '71564', // 이대호
  '71752', // 김태균
  '71432', // 박한이
  '73153', // 이대형
]);

const EARLY_RETIRED_PRE2007_PITCHER_IDS = new Set([
  '89770', // 송진우
  '92704', // 정민철
  '93715', // 구대성
  '95657', // 임창용
  '91848', // 김원형
  '97571', // 손민한
  '96720', // 이상열
  '70425', // 배영수
  '72447', // 권혁
  '72463', // 안지만
  '74513', // 장원준
  '74857', // 정우람
  '75321', // 손승락
  '75421', // 오승환
  '76650', // 진해수
  '76715', // 류현진
]);

/**
 * 2007년 이전 데뷔(등록) 선수들의 2006년 이전 통산 기록 누락을 방지하기 위해
 * 통산 Top 20 후보군 및 현역 2007 이전 데뷔 선수를 KBO 공식 기록실(koreabaseball.com)에서 실시간 보정한다.
 */
async function enrichPre2007CareersFromKbo(
  hitters: CareerHitterAggregate[],
  pitchers: CareerPitcherAggregate[],
): Promise<number> {
  const preHitters = hitters.filter((h) => isPre2007KboId(h.playerId));
  const prePitchers = pitchers.filter((p) => isPre2007KboId(p.playerId));

  const hitterTargetSet = new Set<CareerHitterAggregate>();
  const addTopHitters = (fn: (h: CareerHitterAggregate) => number, n: number) => {
    [...preHitters]
      .sort((a, b) => fn(b) - fn(a))
      .slice(0, n)
      .forEach((h) => hitterTargetSet.add(h));
  };
  for (const h of preHitters) {
    if (h.isActive || EARLY_RETIRED_PRE2007_HITTER_IDS.has(h.playerId)) {
      hitterTargetSet.add(h);
    }
  }
  addTopHitters((h) => h.hits, 25);
  addTopHitters((h) => h.homeRuns, 20);
  addTopHitters((h) => h.rbi, 20);
  addTopHitters((h) => h.steals, 18);

  const pitcherTargetSet = new Set<CareerPitcherAggregate>();
  const addTopPitchers = (fn: (p: CareerPitcherAggregate) => number, n: number) => {
    [...prePitchers]
      .sort((a, b) => fn(b) - fn(a))
      .slice(0, n)
      .forEach((p) => pitcherTargetSet.add(p));
  };
  for (const p of prePitchers) {
    if (p.isActive || EARLY_RETIRED_PRE2007_PITCHER_IDS.has(p.playerId)) {
      pitcherTargetSet.add(p);
    }
  }
  addTopPitchers((p) => p.wins, 20);
  addTopPitchers((p) => p.strikeouts, 20);
  addTopPitchers((p) => p.saves, 18);
  addTopPitchers((p) => p.holds, 18);
  addTopPitchers((p) => p.outs, 20);

  const hitterTargets = [...hitterTargetSet];
  const pitcherTargets = [...pitcherTargetSet];

  let enriched = 0;
  const batchSize = 30;

  for (let i = 0; i < hitterTargets.length; i += batchSize) {
    const batch = hitterTargets.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map((h) => fetchKboOfficialHitterTotal(h.playerId)),
    );
    batch.forEach((h, idx) => {
      const kbo = results[idx];
      if (!kbo || kbo.hits < h.hits) return;
      h.firstYear = Math.min(h.firstYear, kbo.firstYear);
      h.lastYear = Math.max(h.lastYear, kbo.lastYear);
      h.seasons = Math.max(h.seasons, kbo.seasons);
      h.games = kbo.games;
      h.atBats = kbo.atBats;
      h.runs = kbo.runs;
      h.hits = kbo.hits;
      h.homeRuns = kbo.homeRuns;
      h.rbi = kbo.rbi;
      h.steals = kbo.steals;
      h.walks = kbo.walks;
      h.avg = kbo.avg;
      enriched += 1;
    });
  }

  for (let i = 0; i < pitcherTargets.length; i += batchSize) {
    const batch = pitcherTargets.slice(i, i + batchSize);
    const results = await Promise.all(
      batch.map((p) => fetchKboOfficialPitcherTotal(p.playerId)),
    );
    batch.forEach((p, idx) => {
      const kbo = results[idx];
      if (!kbo || kbo.outs < p.outs) return;
      p.firstYear = Math.min(p.firstYear, kbo.firstYear);
      p.lastYear = Math.max(p.lastYear, kbo.lastYear);
      p.seasons = Math.max(p.seasons, kbo.seasons);
      p.games = kbo.games;
      p.wins = kbo.wins;
      p.losses = kbo.losses;
      p.saves = kbo.saves;
      p.holds = kbo.holds;
      p.outs = kbo.outs;
      p.strikeouts = kbo.strikeouts;
      p.earnedRuns = kbo.earnedRuns;
      p.era = kbo.era;
      enriched += 1;
    });
  }

  return enriched;
}

const fmtInt = (n: number) => Math.round(n).toLocaleString('ko-KR');
const fmtAvg = (n: number) => n.toFixed(3).replace(/^0/, '');

function rankList<T>(
  list: T[],
  valueOf: (item: T) => number,
  toEntry: (item: T, rank: number, value: number) => AllTimeLeaderEntry,
  limit = 20,
): AllTimeLeaderEntry[] {
  return [...list]
    .filter((item) => valueOf(item) > 0)
    .sort((a, b) => valueOf(b) - valueOf(a))
    .slice(0, limit)
    .map((item, idx) => toEntry(item, idx + 1, valueOf(item)));
}

export function buildAllTimeLeaderboards(
  hitters: CareerHitterAggregate[],
  pitchers: CareerPitcherAggregate[],
  limit = 20,
): AllTimeLeaderboard[] {
  const activeHitters = hitters.filter((h) => h.isActive);
  const activePitchers = pitchers.filter((p) => p.isActive);

  const hitterSub = (h: CareerHitterAggregate) =>
    `타율 ${fmtAvg(h.avg)} · ${fmtInt(h.homeRuns)}홈런 · ${fmtInt(h.rbi)}타점`;

  const pitcherSub = (p: CareerPitcherAggregate) =>
    `ERA ${p.era.toFixed(2)} · ${p.wins}승 ${p.losses}패 · ${fmtInt(p.strikeouts)}K`;

  const makeHitterEntry = (
    h: CareerHitterAggregate,
    rank: number,
    value: number,
    formattedValue: string,
    sub?: string,
  ): AllTimeLeaderEntry => ({
    rank,
    playerId: h.playerId,
    name: h.name,
    playerType: 'HITTER',
    teamCode: h.teamCode,
    teamName: h.teamName,
    teamShortName: h.teamShortName,
    isActive: h.isActive,
    firstYear: h.firstYear,
    lastYear: h.lastYear,
    seasons: h.seasons,
    value,
    formattedValue,
    subStat: sub ?? hitterSub(h),
  });

  const makePitcherEntry = (
    p: CareerPitcherAggregate,
    rank: number,
    value: number,
    formattedValue: string,
    sub?: string,
  ): AllTimeLeaderEntry => ({
    rank,
    playerId: p.playerId,
    name: p.name,
    playerType: 'PITCHER',
    teamCode: p.teamCode,
    teamName: p.teamName,
    teamShortName: p.teamShortName,
    isActive: p.isActive,
    firstYear: p.firstYear,
    lastYear: p.lastYear,
    seasons: p.seasons,
    value,
    formattedValue,
    subStat: sub ?? pitcherSub(p),
  });

  const warHitters = hitters.filter((h) => h.hasWar);
  const activeWarHitters = activeHitters.filter((h) => h.hasWar);
  const warPitchers = pitchers.filter((p) => p.hasWar);
  const activeWarPitchers = activePitchers.filter((p) => p.hasWar);

  return [
    {
      id: 'HITTER_HITS',
      group: 'HITTER',
      label: '통산 최다 안타',
      shortLabel: '안타',
      unit: '안타',
      description: 'KBO 공식 통산 최다 안타 Top 20 (2007년 이전 데뷔 기록 KBO 공식 보정 반영)',
      isWarMetric: false,
      leaders: rankList(
        hitters,
        (h) => h.hits,
        (h, r, v) => makeHitterEntry(h, r, v, `${fmtInt(v)}`),
        limit,
      ),
      activeLeaders: rankList(
        activeHitters,
        (h) => h.hits,
        (h, r, v) => makeHitterEntry(h, r, v, `${fmtInt(v)}`),
        limit,
      ),
    },
    {
      id: 'HITTER_HR',
      group: 'HITTER',
      label: '통산 최다 홈런',
      shortLabel: '홈런',
      unit: '홈런',
      description: 'KBO 공식 통산 최다 홈런 Top 20 (2007년 이전 데뷔 기록 KBO 공식 보정 반영)',
      isWarMetric: false,
      leaders: rankList(
        hitters,
        (h) => h.homeRuns,
        (h, r, v) =>
          makeHitterEntry(
            h,
            r,
            v,
            `${fmtInt(v)}`,
            `타율 ${fmtAvg(h.avg)} · ${fmtInt(h.hits)}안타 · ${fmtInt(h.rbi)}타점`,
          ),
        limit,
      ),
      activeLeaders: rankList(
        activeHitters,
        (h) => h.homeRuns,
        (h, r, v) =>
          makeHitterEntry(
            h,
            r,
            v,
            `${fmtInt(v)}`,
            `타율 ${fmtAvg(h.avg)} · ${fmtInt(h.hits)}안타 · ${fmtInt(h.rbi)}타점`,
          ),
        limit,
      ),
    },
    {
      id: 'HITTER_RBI',
      group: 'HITTER',
      label: '통산 최다 타점',
      shortLabel: '타점',
      unit: '타점',
      description: 'KBO 공식 통산 최다 타점 Top 20 (2007년 이전 데뷔 기록 KBO 공식 보정 반영)',
      isWarMetric: false,
      leaders: rankList(
        hitters,
        (h) => h.rbi,
        (h, r, v) =>
          makeHitterEntry(
            h,
            r,
            v,
            `${fmtInt(v)}`,
            `타율 ${fmtAvg(h.avg)} · ${fmtInt(h.hits)}안타 · ${fmtInt(h.homeRuns)}홈런`,
          ),
        limit,
      ),
      activeLeaders: rankList(
        activeHitters,
        (h) => h.rbi,
        (h, r, v) =>
          makeHitterEntry(
            h,
            r,
            v,
            `${fmtInt(v)}`,
            `타율 ${fmtAvg(h.avg)} · ${fmtInt(h.hits)}안타 · ${fmtInt(h.homeRuns)}홈런`,
          ),
        limit,
      ),
    },
    {
      id: 'HITTER_SB',
      group: 'HITTER',
      label: '통산 최다 도루',
      shortLabel: '도루',
      unit: '도루',
      description: 'KBO 공식 통산 최다 도루 Top 20 (2007년 이전 데뷔 기록 KBO 공식 보정 반영)',
      isWarMetric: false,
      leaders: rankList(
        hitters,
        (h) => h.steals,
        (h, r, v) =>
          makeHitterEntry(
            h,
            r,
            v,
            `${fmtInt(v)}`,
            `타율 ${fmtAvg(h.avg)} · ${fmtInt(h.hits)}안타 · ${fmtInt(h.runs)}득점`,
          ),
        limit,
      ),
      activeLeaders: rankList(
        activeHitters,
        (h) => h.steals,
        (h, r, v) =>
          makeHitterEntry(
            h,
            r,
            v,
            `${fmtInt(v)}`,
            `타율 ${fmtAvg(h.avg)} · ${fmtInt(h.hits)}안타 · ${fmtInt(h.runs)}득점`,
          ),
        limit,
      ),
    },
    {
      id: 'HITTER_WAR',
      group: 'HITTER',
      label: '타자 누적 WAR (2017~)',
      shortLabel: 'WAR',
      unit: 'WAR',
      description: '공식 WAR 제공 구간(2017~2026) 타자 누적 WAR Top 20',
      isWarMetric: true,
      leaders: rankList(
        warHitters,
        (h) => h.war,
        (h, r, v) => makeHitterEntry(h, r, v, v.toFixed(2)),
        limit,
      ),
      activeLeaders: rankList(
        activeWarHitters,
        (h) => h.war,
        (h, r, v) => makeHitterEntry(h, r, v, v.toFixed(2)),
        limit,
      ),
    },
    {
      id: 'PITCHER_WINS',
      group: 'PITCHER',
      label: '통산 최다승',
      shortLabel: '다승',
      unit: '승',
      description: 'KBO 공식 통산 최다승 Top 20 (2007년 이전 데뷔 기록 KBO 공식 보정 반영)',
      isWarMetric: false,
      leaders: rankList(
        pitchers,
        (p) => p.wins,
        (p, r, v) =>
          makePitcherEntry(
            p,
            r,
            v,
            `${fmtInt(v)}승`,
            `ERA ${p.era.toFixed(2)} · ${outsToInnings(p.outs)}이닝 · ${fmtInt(p.strikeouts)}K`,
          ),
        limit,
      ),
      activeLeaders: rankList(
        activePitchers,
        (p) => p.wins,
        (p, r, v) =>
          makePitcherEntry(
            p,
            r,
            v,
            `${fmtInt(v)}승`,
            `ERA ${p.era.toFixed(2)} · ${outsToInnings(p.outs)}이닝 · ${fmtInt(p.strikeouts)}K`,
          ),
        limit,
      ),
    },
    {
      id: 'PITCHER_SO',
      group: 'PITCHER',
      label: '통산 최다 탈삼진',
      shortLabel: '탈삼진',
      unit: 'K',
      description: 'KBO 공식 통산 최다 탈삼진 Top 20 (2007년 이전 데뷔 기록 KBO 공식 보정 반영)',
      isWarMetric: false,
      leaders: rankList(
        pitchers,
        (p) => p.strikeouts,
        (p, r, v) =>
          makePitcherEntry(
            p,
            r,
            v,
            `${fmtInt(v)}K`,
            `ERA ${p.era.toFixed(2)} · ${p.wins}승 ${p.losses}패 · ${outsToInnings(p.outs)}이닝`,
          ),
        limit,
      ),
      activeLeaders: rankList(
        activePitchers,
        (p) => p.strikeouts,
        (p, r, v) =>
          makePitcherEntry(
            p,
            r,
            v,
            `${fmtInt(v)}K`,
            `ERA ${p.era.toFixed(2)} · ${p.wins}승 ${p.losses}패 · ${outsToInnings(p.outs)}이닝`,
          ),
        limit,
      ),
    },
    {
      id: 'PITCHER_SAVES',
      group: 'PITCHER',
      label: '통산 최다 세이브',
      shortLabel: '세이브',
      unit: '세이브',
      description: 'KBO 공식 통산 최다 세이브 Top 20 (2007년 이전 데뷔 기록 KBO 공식 보정 반영)',
      isWarMetric: false,
      leaders: rankList(
        pitchers,
        (p) => p.saves,
        (p, r, v) =>
          makePitcherEntry(
            p,
            r,
            v,
            `${fmtInt(v)}SV`,
            `ERA ${p.era.toFixed(2)} · ${p.games}경기 · ${p.holds}홀드`,
          ),
        limit,
      ),
      activeLeaders: rankList(
        activePitchers,
        (p) => p.saves,
        (p, r, v) =>
          makePitcherEntry(
            p,
            r,
            v,
            `${fmtInt(v)}SV`,
            `ERA ${p.era.toFixed(2)} · ${p.games}경기 · ${p.holds}홀드`,
          ),
        limit,
      ),
    },
    {
      id: 'PITCHER_HOLDS',
      group: 'PITCHER',
      label: '통산 최다 홀드',
      shortLabel: '홀드',
      unit: '홀드',
      description: 'KBO 공식 통산 최다 홀드 Top 20 (2007년 이전 데뷔 기록 KBO 공식 보정 반영)',
      isWarMetric: false,
      leaders: rankList(
        pitchers,
        (p) => p.holds,
        (p, r, v) =>
          makePitcherEntry(
            p,
            r,
            v,
            `${fmtInt(v)}HLD`,
            `ERA ${p.era.toFixed(2)} · ${p.games}경기 · ${p.saves}세이브`,
          ),
        limit,
      ),
      activeLeaders: rankList(
        activePitchers,
        (p) => p.holds,
        (p, r, v) =>
          makePitcherEntry(
            p,
            r,
            v,
            `${fmtInt(v)}HLD`,
            `ERA ${p.era.toFixed(2)} · ${p.games}경기 · ${p.saves}세이브`,
          ),
        limit,
      ),
    },
    {
      id: 'PITCHER_INNINGS',
      group: 'PITCHER',
      label: '통산 최다 이닝',
      shortLabel: '이닝',
      unit: '이닝',
      description: 'KBO 공식 통산 최다 이닝 Top 20 (2007년 이전 데뷔 기록 KBO 공식 보정 반영)',
      isWarMetric: false,
      leaders: rankList(
        pitchers,
        (p) => Number((p.outs / 3).toFixed(2)),
        (p, r, v) => makePitcherEntry(p, r, v, outsToInnings(p.outs)),
        limit,
      ),
      activeLeaders: rankList(
        activePitchers,
        (p) => Number((p.outs / 3).toFixed(2)),
        (p, r, v) => makePitcherEntry(p, r, v, outsToInnings(p.outs)),
        limit,
      ),
    },
    {
      id: 'PITCHER_WAR',
      group: 'PITCHER',
      label: '투수 누적 WAR (2017~)',
      shortLabel: 'WAR',
      unit: 'WAR',
      description: '공식 WAR 제공 구간(2017~2026) 투수 누적 WAR Top 20',
      isWarMetric: true,
      leaders: rankList(
        warPitchers,
        (p) => p.war,
        (p, r, v) => makePitcherEntry(p, r, v, v.toFixed(2)),
        limit,
      ),
      activeLeaders: rankList(
        activeWarPitchers,
        (p) => p.war,
        (p, r, v) => makePitcherEntry(p, r, v, v.toFixed(2)),
        limit,
      ),
    },
  ];
}

interface MilestoneRule {
  metricKey: string;
  metricLabel: string;
  unit: string;
  targets: number[];
  maxGap: number;
  minPct: number;
  basePrestige: number;
}

const HITTER_MILESTONE_RULES: Array<
  MilestoneRule & {
    getCurrent: (h: CareerHitterAggregate) => number;
    getLastSeason: (h: CareerHitterAggregate) => number;
  }
> = [
  {
    metricKey: 'HITS',
    metricLabel: '통산 안타',
    unit: '안타',
    targets: [3000, 2500, 2000, 1500, 1000],
    maxGap: 200,
    minPct: 84,
    basePrestige: 100,
    getCurrent: (h) => h.hits,
    getLastSeason: (h) => h.lastSeasonHits,
  },
  {
    metricKey: 'HR',
    metricLabel: '통산 홈런',
    unit: '홈런',
    targets: [550, 500, 450, 400, 350, 300, 250, 200, 150, 100],
    maxGap: 35,
    minPct: 84,
    basePrestige: 105,
    getCurrent: (h) => h.homeRuns,
    getLastSeason: (h) => h.lastSeasonHr,
  },
  {
    metricKey: 'RBI',
    metricLabel: '통산 타점',
    unit: '타점',
    targets: [2000, 1800, 1500, 1200, 1000, 800],
    maxGap: 140,
    minPct: 86,
    basePrestige: 88,
    getCurrent: (h) => h.rbi,
    getLastSeason: (h) => h.lastSeasonRbi,
  },
  {
    metricKey: 'SB',
    metricLabel: '통산 도루',
    unit: '도루',
    targets: [550, 500, 400, 300, 250, 200],
    maxGap: 45,
    minPct: 84,
    basePrestige: 82,
    getCurrent: (h) => h.steals,
    getLastSeason: (h) => h.lastSeasonSb,
  },
];

const PITCHER_MILESTONE_RULES: Array<
  MilestoneRule & {
    getCurrent: (p: CareerPitcherAggregate) => number;
    getLastSeason: (p: CareerPitcherAggregate) => number;
  }
> = [
  {
    metricKey: 'WINS',
    metricLabel: '통산 다승',
    unit: '승',
    targets: [200, 180, 150, 130, 120, 100],
    maxGap: 18,
    minPct: 84,
    basePrestige: 112,
    getCurrent: (p) => p.wins,
    getLastSeason: (p) => p.lastSeasonWins,
  },
  {
    metricKey: 'SO',
    metricLabel: '통산 탈삼진',
    unit: 'K',
    targets: [2500, 2000, 1800, 1500, 1200, 1000],
    maxGap: 180,
    minPct: 85,
    basePrestige: 96,
    getCurrent: (p) => p.strikeouts,
    getLastSeason: (p) => p.lastSeasonSo,
  },
  {
    metricKey: 'SAVES',
    metricLabel: '통산 세이브',
    unit: '세이브',
    targets: [400, 350, 300, 250, 200, 150, 100],
    maxGap: 35,
    minPct: 82,
    basePrestige: 94,
    getCurrent: (p) => p.saves,
    getLastSeason: (p) => p.lastSeasonSaves,
  },
  {
    metricKey: 'HOLDS',
    metricLabel: '통산 홀드',
    unit: '홀드',
    targets: [250, 200, 150, 100],
    maxGap: 25,
    minPct: 82,
    basePrestige: 86,
    getCurrent: (p) => p.holds,
    getLastSeason: (p) => p.lastSeasonHolds,
  },
  {
    metricKey: 'INNINGS',
    metricLabel: '통산 이닝',
    unit: '이닝',
    targets: [3000, 2500, 2000, 1800, 1500, 1000],
    maxGap: 180,
    minPct: 86,
    basePrestige: 85,
    getCurrent: (p) => Math.floor(p.outs / 3),
    getLastSeason: (p) => Math.floor(p.lastSeasonOuts / 3),
  },
];

export function buildActiveMilestoneCountdowns(
  hitters: CareerHitterAggregate[],
  pitchers: CareerPitcherAggregate[],
  limit = 36,
): MilestoneCountdownItem[] {
  const items: MilestoneCountdownItem[] = [];

  const evaluateRule = (
    base: {
      playerId: string;
      name: string;
      playerType: 'HITTER' | 'PITCHER';
      teamCode: string;
      teamName: string;
      teamShortName: string;
      seasons: number;
      firstYear: number;
    },
    rule: MilestoneRule,
    current: number,
    lastSeasonValue: number,
  ) => {
    if (current <= 0) return;
    const nextTarget = [...rule.targets].reverse().find((t) => t > current);
    if (!nextTarget) return;

    const remaining = nextTarget - current;
    const progressPct = Number(((current / nextTarget) * 100).toFixed(1));
    if (remaining > rule.maxGap || progressPct < rule.minPct) return;

    const likelyNextSeason =
      lastSeasonValue > 0 && remaining <= Math.ceil(lastSeasonValue * 1.15);

    const tierBoost =
      rule.targets.indexOf(nextTarget) <= 1
        ? 35
        : rule.targets.indexOf(nextTarget) <= 3
          ? 18
          : 5;
    const proximityBoost = (progressPct - 80) * 2.2;
    const paceBoost = likelyNextSeason ? 16 : 0;
    const prestigeScore = Number(
      (rule.basePrestige + tierBoost + proximityBoost + paceBoost).toFixed(1),
    );

    items.push({
      id: `${base.playerId}-${rule.metricKey}-${nextTarget}`,
      playerId: base.playerId,
      name: base.name,
      playerType: base.playerType,
      teamCode: base.teamCode,
      teamName: base.teamName,
      teamShortName: base.teamShortName,
      metricKey: rule.metricKey,
      metricLabel: rule.metricLabel,
      milestoneLabel: `${fmtInt(nextTarget)}${rule.unit}`,
      unit: rule.unit,
      current,
      target: nextTarget,
      remaining,
      progressPct,
      lastSeasonValue,
      likelyNextSeason,
      prestigeScore,
      seasons: base.seasons,
      firstYear: base.firstYear,
    });
  };

  for (const h of hitters) {
    if (!h.isActive) continue;
    for (const rule of HITTER_MILESTONE_RULES) {
      evaluateRule(
        {
          playerId: h.playerId,
          name: h.name,
          playerType: 'HITTER',
          teamCode: h.teamCode,
          teamName: h.teamName,
          teamShortName: h.teamShortName,
          seasons: h.seasons,
          firstYear: h.firstYear,
        },
        rule,
        rule.getCurrent(h),
        rule.getLastSeason(h),
      );
    }
  }

  for (const p of pitchers) {
    if (!p.isActive) continue;
    for (const rule of PITCHER_MILESTONE_RULES) {
      evaluateRule(
        {
          playerId: p.playerId,
          name: p.name,
          playerType: 'PITCHER',
          teamCode: p.teamCode,
          teamName: p.teamName,
          teamShortName: p.teamShortName,
          seasons: p.seasons,
          firstYear: p.firstYear,
        },
        rule,
        rule.getCurrent(p),
        rule.getLastSeason(p),
      );
    }
  }

  return items
    .sort((a, b) => b.prestigeScore - a.prestigeScore || b.progressPct - a.progressPct)
    .slice(0, limit);
}

const CACHE_TTL_MS = 1000 * 60 * 30;
let cachedReport: { expiresAt: number; data: AllTimeRecordsReport } | null = null;
let inflightReport: Promise<AllTimeRecordsReport> | null = null;

async function fetchSeasonPlayers(
  year: number,
  type: 'HITTER' | 'PITCHER',
  latestYear: number,
): Promise<Raw[]> {
  const url = `https://api-gw.sports.naver.com/statistics/categories/kbo/seasons/${year}/players?playerType=${type}&pageSize=500`;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const json = await fetchNaverJson(url, {
      revalidate: year >= latestYear ? REVALIDATE.season : REVALIDATE.archived,
      retries: 8,
      timeoutMs: 2500,
    }).catch(() => null);
    const rows = (json?.result?.seasonPlayerStats ?? []) as Raw[];
    if (rows.length > 0) return rows;
  }
  return [];
}

export async function fetchAllTimeRecords(): Promise<AllTimeRecordsReport> {
  const currentYear = new Date().getFullYear();
  if (currentYear <= SNAPSHOT_MAX_YEAR) {
    return getAllTimeRecordsSnapshot();
  }

  if (cachedReport && cachedReport.expiresAt > Date.now()) {
    return cachedReport.data;
  }
  if (inflightReport) {
    return inflightReport;
  }

  inflightReport = (async () => {
    const latestYear = Math.max(2026, new Date().getFullYear());
    const years: number[] = [];
    for (let y = CAREER_FROM; y <= latestYear; y += 1) years.push(y);

    const hitterMapByYear = new Map<number, Raw[]>();
    const pitcherMapByYear = new Map<number, Raw[]>();

    const chunkSize = 5;
    for (let i = 0; i < years.length; i += chunkSize) {
      const chunk = years.slice(i, i + chunkSize);
      const batch = await Promise.all(
        chunk.map(async (y) => {
          const [hitters, pitchers] = await Promise.all([
            fetchSeasonPlayers(y, 'HITTER', latestYear),
            fetchSeasonPlayers(y, 'PITCHER', latestYear),
          ]);
          return { year: y, hitters, pitchers };
        }),
      );
      for (const item of batch) {
        hitterMapByYear.set(item.year, item.hitters);
        pitcherMapByYear.set(item.year, item.pitchers);
      }
    }

    // 혹시라도 빈 배열이 떨어진 시즌이 있으면 1회 추가 복구 시도
    const missingTasks: Array<{ year: number; type: 'HITTER' | 'PITCHER' }> = [];
    for (const y of years) {
      if ((hitterMapByYear.get(y)?.length ?? 0) === 0) {
        missingTasks.push({ year: y, type: 'HITTER' });
      }
      if ((pitcherMapByYear.get(y)?.length ?? 0) === 0) {
        missingTasks.push({ year: y, type: 'PITCHER' });
      }
    }
    if (missingTasks.length > 0) {
      await Promise.all(
        missingTasks.map(async ({ year, type }) => {
          const rows = await fetchSeasonPlayers(year, type, latestYear);
          if (rows.length > 0) {
            if (type === 'HITTER') hitterMapByYear.set(year, rows);
            else pitcherMapByYear.set(year, rows);
          }
        }),
      );
    }

    const hitterSeasonRows = years.map((y) => ({
      year: y,
      rows: hitterMapByYear.get(y) ?? [],
    }));
    const pitcherSeasonRows = years.map((y) => ({
      year: y,
      rows: pitcherMapByYear.get(y) ?? [],
    }));

    const { hitters, pitchers } = aggregateCareerTotals(
      hitterSeasonRows,
      pitcherSeasonRows,
      latestYear,
    );

    const kboEnrichedCount = await enrichPre2007CareersFromKbo(hitters, pitchers);

    const leaderboards = buildAllTimeLeaderboards(hitters, pitchers, 20);
    const milestones = buildActiveMilestoneCountdowns(hitters, pitchers, 36);

    const activeIds = new Set<string>();
    for (const h of hitters) if (h.isActive) activeIds.add(h.playerId);
    for (const p of pitchers) if (p.isActive) activeIds.add(p.playerId);

    const report: AllTimeRecordsReport = {
      fromYear: CAREER_FROM,
      toYear: latestYear,
      warFromYear: ADVANCED_FROM,
      kboEnrichedCount,
      totalHittersIndexed: hitters.length,
      totalPitchersIndexed: pitchers.length,
      activePlayerCount: activeIds.size,
      leaderboards,
      milestones,
      generatedAt: new Date().toISOString(),
    };

    // 전 시즌이 정상 수집된 경우에만 30분 캐시에 저장한다.
    const allSeasonsComplete =
      hitterSeasonRows.every((s) => s.rows.length > 0) &&
      pitcherSeasonRows.every((s) => s.rows.length > 0);
    if (allSeasonsComplete) {
      cachedReport = {
        expiresAt: Date.now() + CACHE_TTL_MS,
        data: report,
      };
    }

    return report;
  })();

  try {
    return await inflightReport;
  } finally {
    inflightReport = null;
  }
}
