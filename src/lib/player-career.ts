import { fetchNaverJson, REVALIDATE } from '@/lib/naver';
import { getSeasonSnapshot, SNAPSHOT_MAX_YEAR } from '@/lib/snapshots';
import {
  ADVANCED_FROM,
  CAREER_FROM,
  CareerBattingSeason,
  CareerPitchingSeason,
  PlayerCareer,
  PlayerPercentileMetric,
  PlayerSeasonPercentileReport,
} from '@/types/player-career';
import { findTeam, naverCodeOf } from '@/lib/team-assets';
import { fetchLeagueContext, LeagueYear } from '@/lib/league-context';
import { resolveHitterPosition } from '@/lib/player-positions';
import { getPitcherScoutingReport } from '@/lib/pitcher-repertoire';

/** 네이버가 KBO 기록을 주는 첫 시즌 */
export const FIRST_SEASON = CAREER_FROM;

type Raw = Record<string, any>;

const num = (v: unknown): number => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** 0 이면 값이 없는 것으로 본다. WAR·wRC+ 는 없는 시즌에 0 으로 온다. */
const advanced = (year: number, v: unknown): number | null => {
  if (year < ADVANCED_FROM) return null;
  const n = num(v);
  return n === 0 ? null : n;
};

/**
 * 이닝을 아웃 수로 바꾼다. `pitcherInning` 은 숫자(155)로 올 때도 있고
 * "138 2/3" 같은 문자열로 올 때도 있다.
 */
export function inningsToOuts(v: unknown): number {
  if (typeof v === 'number') return Math.round(v * 3);
  const s = String(v ?? '').trim();
  if (!s) return 0;
  const m = /^(\d+)?\s*(?:(\d)\/3)?$/.exec(s);
  if (!m) return Math.round(num(s) * 3);
  return num(m[1]) * 3 + num(m[2]);
}

export function outsToInnings(outs: number): string {
  const whole = Math.floor(outs / 3);
  const rest = outs % 3;
  return rest === 0 ? String(whole) : `${whole} ${rest}/3`;
}

function seasonRowsFromSnapshot(year: number, type: 'HITTER' | 'PITCHER'): Raw[] | null {
  if (year > SNAPSHOT_MAX_YEAR) return null;
  const snap = getSeasonSnapshot(year);
  if (!snap) return [];

  if (type === 'HITTER') {
    return snap.hitters.map((h) => {
      const asset = findTeam(h.team);
      const teamCode = asset ? (naverCodeOf(asset.code) ?? asset.code) : h.team;
      return {
        year,
        playerId: h.playerId,
        playerName: h.name,
        teamId: teamCode,
        teamName: asset?.name ?? h.team,
        teamShortName: asset?.shortName ?? h.team,
        profile: JSON.stringify({
          name: h.name,
          teamCode,
          teamName: asset?.name ?? h.team,
          position: h.position ?? '',
        }),
        hitterGameCount: h.games,
        hitterAb: 0,
        hitterHit: h.hits,
        hitterH2: 0,
        hitterH3: 0,
        hitterHr: h.homeRuns,
        hitterRbi: h.rbi,
        hitterRun: 0,
        hitterSb: h.steals,
        hitterBb: 0,
        hitterKk: 0,
        hitterHra: h.avg,
        hitterObp: h.obp,
        hitterSlg: h.slg,
        hitterOps: h.ops,
        hitterWrcPlus: h.wrcPlus ?? 0,
        hitterWar: h.war,
      };
    });
  }

  return snap.pitchers.map((p) => {
    const asset = findTeam(p.team);
    const teamCode = asset ? (naverCodeOf(asset.code) ?? asset.code) : p.team;
    return {
      year,
      playerId: p.playerId,
      playerName: p.name,
      teamId: teamCode,
      teamName: asset?.name ?? p.team,
      teamShortName: asset?.shortName ?? p.team,
      profile: JSON.stringify({
        name: p.name,
        teamCode,
        teamName: asset?.name ?? p.team,
        position: '투수',
      }),
      pitcherGameCount: p.games,
      pitcherWin: p.wins,
      pitcherLose: p.losses,
      pitcherSave: p.saves,
      pitcherHold: p.holds,
      pitcherInning: p.innings,
      pitcherKk: p.strikeouts,
      pitcherBb: 0,
      pitcherEr: 0,
      pitcherEra: p.era,
      pitcherWhip: p.whip,
      pitcherWar: p.war,
    };
  });
}

async function fetchSeason(year: number, type: 'HITTER' | 'PITCHER', isCurrent: boolean) {
  // 2008~2026 확정 시즌은 내장 공식 스냅샷에서 즉시 반환 (Vercel 클라우드 IP 타임아웃 제거)
  if (year <= SNAPSHOT_MAX_YEAR) {
    return seasonRowsFromSnapshot(year, type) ?? [];
  }
  const url = `https://api-gw.sports.naver.com/statistics/categories/kbo/seasons/${year}/players?playerType=${type}&pageSize=500`;
  const json = await fetchNaverJson(url, {
    revalidate: isCurrent ? REVALIDATE.season : REVALIDATE.archived,
  });
  return (json?.result?.seasonPlayerStats ?? []) as Raw[];
}

/** 2007년 기록은 teamName 이 비어 있다. profile JSON 에서 꺼내 채운다. */
function teamOf(r: Raw): { name: string; short: string } {
  const direct = String(r.teamShortName || r.teamName || '');
  if (direct) return { name: String(r.teamName || direct), short: direct };
  let profile: Raw = {};
  try {
    profile = JSON.parse(String(r.profile ?? '{}'));
  } catch {
    profile = {};
  }
  const asset = findTeam(String(profile.teamCode ?? ''), String(profile.teamName ?? ''));
  return {
    name: asset?.name ?? String(profile.teamName ?? ''),
    short: asset?.shortName ?? String(profile.teamName ?? ''),
  };
}

function toBatting(r: Raw): CareerBattingSeason {
  const year = num(r.year);
  const team = teamOf(r);
  return {
    year,
    teamName: team.name,
    teamShortName: team.short,
    games: num(r.hitterGameCount),
    atBats: num(r.hitterAb),
    hits: num(r.hitterHit),
    doubles: num(r.hitterH2),
    triples: num(r.hitterH3),
    homeRuns: num(r.hitterHr),
    rbi: num(r.hitterRbi),
    runs: num(r.hitterRun),
    steals: num(r.hitterSb),
    walks: num(r.hitterBb),
    strikeouts: num(r.hitterKk),
    avg: num(r.hitterHra),
    obp: num(r.hitterObp),
    slg: num(r.hitterSlg),
    ops: num(r.hitterOps),
    wrcPlus: advanced(year, r.hitterWrcPlus),
    war: advanced(year, r.hitterWar),
    opsPlus: null,
  };
}

function toPitching(r: Raw): CareerPitchingSeason {
  const year = num(r.year);
  const outs = inningsToOuts(r.pitcherInning);
  const team = teamOf(r);
  return {
    year,
    teamName: team.name,
    teamShortName: team.short,
    games: num(r.pitcherGameCount),
    wins: num(r.pitcherWin),
    losses: num(r.pitcherLose),
    saves: num(r.pitcherSave),
    holds: num(r.pitcherHold),
    innings: outsToInnings(outs),
    outs,
    strikeouts: num(r.pitcherKk),
    walks: num(r.pitcherBb),
    earnedRuns: num(r.pitcherEr),
    era: num(r.pitcherEra),
    whip: num(r.pitcherWhip),
    war: advanced(year, r.pitcherWar),
    eraPlus: null,
  };
}

/** 합계. 비율 지표는 더하면 안 되므로 누적값에서 다시 계산한다. */
export function battingTotal(rows: CareerBattingSeason[]): CareerBattingSeason | null {
  if (rows.length === 0) return null;
  const s = <K extends keyof CareerBattingSeason>(k: K) =>
    rows.reduce((a, r) => a + (r[k] as number), 0);

  const ab = s('atBats');
  const hits = s('hits');
  const walks = s('walks');
  const doubles = s('doubles');
  const triples = s('triples');
  const hr = s('homeRuns');

  // 타수가 있는 경우 누적값으로 직접 계산, 스냅샷처럼 타수 미수집 행은 시즌 가중 평균으로 계산한다.
  let avg: number;
  let obp: number;
  let slg: number;
  if (ab > 0) {
    avg = hits / ab;
    obp = ab + walks > 0 ? (hits + walks) / (ab + walks) : 0;
    const singles = hits - doubles - triples - hr;
    slg = (singles + doubles * 2 + triples * 3 + hr * 4) / ab;
  } else {
    const weightOf = (r: CareerBattingSeason) =>
      r.avg > 0 && r.hits > 0 ? r.hits / r.avg : Math.max(r.games, 1);
    const totalW = rows.reduce((a, r) => a + weightOf(r), 0);
    avg = totalW > 0 ? rows.reduce((a, r) => a + r.avg * weightOf(r), 0) / totalW : 0;
    obp = totalW > 0 ? rows.reduce((a, r) => a + r.obp * weightOf(r), 0) / totalW : 0;
    slg = totalW > 0 ? rows.reduce((a, r) => a + r.slg * weightOf(r), 0) / totalW : 0;
  }
  const warSum = rows.filter((r) => r.war !== null).reduce((a, r) => a + (r.war ?? 0), 0);

  return {
    year: 0,
    teamName: '',
    teamShortName: '통산',
    games: s('games'),
    atBats: ab,
    hits,
    doubles,
    triples,
    homeRuns: hr,
    rbi: s('rbi'),
    runs: s('runs'),
    steals: s('steals'),
    walks,
    strikeouts: s('strikeouts'),
    avg,
    obp,
    slg,
    ops: obp + slg,
    wrcPlus: null,
    war: rows.some((r) => r.war !== null) ? warSum : null,
    opsPlus: null,
  };
}

export function pitchingTotal(rows: CareerPitchingSeason[]): CareerPitchingSeason | null {
  if (rows.length === 0) return null;
  const s = <K extends keyof CareerPitchingSeason>(k: K) =>
    rows.reduce((a, r) => a + (r[k] as number), 0);

  const outs = s('outs');
  const innings = outs / 3;
  const er = s('earnedRuns');
  const walks = s('walks');
  // 피안타가 목록에 없어 WHIP 은 시즌 WHIP 을 이닝으로 가중 평균한다.
  const whipWeighted =
    outs > 0 ? rows.reduce((a, r) => a + r.whip * r.outs, 0) / outs : 0;
  const warSum = rows.filter((r) => r.war !== null).reduce((a, r) => a + (r.war ?? 0), 0);

  const era =
    er > 0 || !rows.some((r) => r.era > 0)
      ? innings > 0
        ? (er * 9) / innings
        : 0
      : outs > 0
        ? rows.reduce((a, r) => a + r.era * r.outs, 0) / outs
        : 0;

  return {
    year: 0,
    teamName: '',
    teamShortName: '통산',
    games: s('games'),
    wins: s('wins'),
    losses: s('losses'),
    saves: s('saves'),
    holds: s('holds'),
    innings: outsToInnings(outs),
    outs,
    strikeouts: s('strikeouts'),
    walks,
    earnedRuns: er,
    era,
    whip: whipWeighted,
    war: rows.some((r) => r.war !== null) ? warSum : null,
    eraPlus: null,
  };
}

/**
 * 시대 보정 지표.
 *
 * 리그 평균자책이 2012년 3.82, 2014년 5.22 로 크게 움직여서 ERA 를 그냥 비교하면
 * 시대 차이가 선수 실력으로 보인다. 그래서 그 선수가 던진 **각 시즌의** 리그 평균으로
 * 기대 자책점을 만들어 실제 자책점과 견준다. 한 시즌만 잘 던진 선수와 오래 던진
 * 선수를 같은 기준에 놓는다.
 *
 *   ERA+ = (그 이닝을 리그 평균 투수가 던졌을 때의 자책점) / (실제 자책점) x 100
 *   OPS+ = (출루율/리그출루율 + 장타율/리그장타율 - 1) x 100
 *
 * 100 이 리그 평균이고 높을수록 좋다. 리그 기준선이 없는 시즌은 null 로 둔다.
 */
export function eraPlus(
  rows: Array<{ year: number; outs: number; earnedRuns: number; era?: number }>,
  league: Map<number, LeagueYear>,
): number | null {
  let expected = 0;
  let actual = 0;
  for (const r of rows) {
    const lg = league.get(r.year);
    if (!lg || lg.era <= 0) continue;
    expected += (lg.era * (r.outs / 3)) / 9;
    actual += r.earnedRuns > 0 ? r.earnedRuns : ((r.era ?? 0) * (r.outs / 3)) / 9;
  }
  if (expected <= 0 || actual <= 0) return null;
  return (expected / actual) * 100;
}

export function opsPlus(
  obp: number,
  slg: number,
  rows: Array<{ year: number; atBats: number; games?: number; hits?: number; avg?: number }>,
  league: Map<number, LeagueYear>,
): number | null {
  // 리그 기준선은 그 선수가 뛴 시즌들을 타수(미수집 시 안타/타율 또는 경기수)로 가중 평균한다.
  let ab = 0;
  let lgObp = 0;
  let lgSlg = 0;
  for (const r of rows) {
    const lg = league.get(r.year);
    if (!lg || lg.obp <= 0 || lg.slg <= 0) continue;
    const w =
      r.atBats > 0
        ? r.atBats
        : r.avg && r.avg > 0 && r.hits
          ? r.hits / r.avg
          : (r.games ?? 0);
    if (w <= 0) continue;
    ab += w;
    lgObp += lg.obp * w;
    lgSlg += lg.slg * w;
  }
  if (ab <= 0) return null;
  const baseObp = lgObp / ab;
  const baseSlg = lgSlg / ab;
  if (baseObp <= 0 || baseSlg <= 0) return null;
  return (obp / baseObp + slg / baseSlg - 1) * 100;
}

const rate = (n: number) => n.toFixed(3).replace(/^0/, '');

/**
 * 한 시즌 동료 선수 풀에서 특정 선수의 각 지표별 리그 상위 백분위(1~99)와 순위를 계산한다.
 * higherIsBetter=false 면(ERA, WHIP 등) 값이 낮을수록 백분위가 높다.
 */
export function calculateMetricPercentile(
  values: number[],
  targetValue: number,
  higherIsBetter = true,
): { percentile: number; rank: number; totalPool: number } {
  const totalPool = values.length;
  if (totalPool <= 1) return { percentile: 50, rank: 1, totalPool: Math.max(1, totalPool) };

  const sorted = [...values].sort((a, b) => (higherIsBetter ? b - a : a - b));
  const betterCount = values.filter((v) =>
    higherIsBetter ? v > targetValue : v < targetValue,
  ).length;
  const equalCount = values.filter((v) => v === targetValue).length;
  const rank = betterCount + 1;

  // 나보다 뒤처진 선수 비율 + 동률의 절반을 백분위(1~99)로 환산한다.
  const worseCount = totalPool - betterCount - equalCount;
  const rawPct = ((worseCount + (equalCount - 1) * 0.5) / Math.max(1, totalPool - 1)) * 100;
  const percentile = Math.max(1, Math.min(99, Math.round(rawPct)));

  return { percentile, rank: Math.min(totalPool, Math.max(1, sorted.indexOf(targetValue) + 1 || rank)), totalPool };
}

export function buildSeasonPercentileReport(
  year: number,
  playerType: 'HITTER' | 'PITCHER',
  seasonPool: Raw[],
  playerId: string,
): PlayerSeasonPercentileReport | null {
  const me = seasonPool.find((r) => String(r.playerId) === playerId);
  if (!me) return null;

  if (playerType === 'HITTER') {
    const hasAb = seasonPool.some((r) => num(r.hitterAb) > 0);
    let pool: Raw[];
    let qualificationNote: string;
    if (hasAb) {
      const minAb = num(me.hitterAb) >= 50 ? 50 : 15;
      pool = seasonPool.filter(
        (r) => num(r.hitterAb) >= minAb || String(r.playerId) === playerId,
      );
      qualificationNote = `${year} 시즌 ${minAb}타석 이상 타자 ${pool.length}명 대비 백분위`;
    } else {
      const minGames = num(me.hitterGameCount) >= 30 ? 30 : 10;
      pool = seasonPool.filter(
        (r) => num(r.hitterGameCount) >= minGames || String(r.playerId) === playerId,
      );
      qualificationNote = `${year} 시즌 ${minGames}경기 이상 타자 ${pool.length}명 대비 백분위`;
    }
    if (pool.length < 5) return null;

    const defs: Array<{
      key: string;
      label: string;
      get: (r: Raw) => number;
      fmt: (v: number) => string;
      higher: boolean;
    }> = [];

    if (year >= ADVANCED_FROM && pool.some((r) => num(r.hitterWar) !== 0)) {
      defs.push({
        key: 'war',
        label: 'WAR (대체선수 대비 승수)',
        get: (r) => num(r.hitterWar),
        fmt: (v) => v.toFixed(2),
        higher: true,
      });
    }
    defs.push(
      {
        key: 'ops',
        label: 'OPS (출루율+장타율)',
        get: (r) => num(r.hitterOps),
        fmt: (v) => rate(v),
        higher: true,
      },
      {
        key: 'avg',
        label: '타율 (AVG)',
        get: (r) => num(r.hitterHra),
        fmt: (v) => rate(v),
        higher: true,
      },
      {
        key: 'obp',
        label: '출루율 (OBP)',
        get: (r) => num(r.hitterObp),
        fmt: (v) => rate(v),
        higher: true,
      },
      {
        key: 'slg',
        label: '장타율 (SLG)',
        get: (r) => num(r.hitterSlg),
        fmt: (v) => rate(v),
        higher: true,
      },
      {
        key: 'hr',
        label: '홈런 (HR)',
        get: (r) => num(r.hitterHr),
        fmt: (v) => `${v}개`,
        higher: true,
      },
    );

    const metrics: PlayerPercentileMetric[] = defs.map((d) => {
      const myVal = d.get(me);
      const stats = calculateMetricPercentile(pool.map(d.get), myVal, d.higher);
      return {
        key: d.key,
        label: d.label,
        valueLabel: d.fmt(myVal),
        ...stats,
      };
    });

    return {
      year,
      playerType: 'HITTER',
      qualificationNote,
      metrics,
    };
  }

  // 투수 백분위: 최소 20이닝(60아웃) 이상 소화한 투수 풀과 비교
  const myOuts = inningsToOuts(me.pitcherInning);
  const minOuts = myOuts >= 60 ? 60 : 15;
  const pool = seasonPool.filter(
    (r) => inningsToOuts(r.pitcherInning) >= minOuts || String(r.playerId) === playerId,
  );
  if (pool.length < 5) return null;

  const defs: Array<{
    key: string;
    label: string;
    get: (r: Raw) => number;
    fmt: (v: number, r: Raw) => string;
    higher: boolean;
  }> = [];

  if (year >= ADVANCED_FROM && pool.some((r) => num(r.pitcherWar) !== 0)) {
    defs.push({
      key: 'war',
      label: 'WAR (대체선수 대비 승수)',
      get: (r) => num(r.pitcherWar),
      fmt: (v) => v.toFixed(2),
      higher: true,
    });
  }
  defs.push(
    {
      key: 'era',
      label: '평균자책점 (ERA)',
      get: (r) => num(r.pitcherEra),
      fmt: (v) => v.toFixed(2),
      higher: false, // 낮을수록 상위 %
    },
    {
      key: 'whip',
      label: '이닝당 출루허용 (WHIP)',
      get: (r) => num(r.pitcherWhip),
      fmt: (v) => v.toFixed(2),
      higher: false, // 낮을수록 상위 %
    },
    {
      key: 'k',
      label: '탈삼진 (SO)',
      get: (r) => num(r.pitcherKk),
      fmt: (v) => `${v}개`,
      higher: true,
    },
    {
      key: 'ip',
      label: '소화 이닝 (IP)',
      get: (r) => inningsToOuts(r.pitcherInning),
      fmt: (_, r) => `${outsToInnings(inningsToOuts(r.pitcherInning))}이닝`,
      higher: true,
    },
    {
      key: 'wins',
      label: '승+세이브+홀드 기여',
      get: (r) => num(r.pitcherWin) + num(r.pitcherSave) + num(r.pitcherHold),
      fmt: (_, r) => `${num(r.pitcherWin)}승 ${num(r.pitcherSave)}세 ${num(r.pitcherHold)}홀`,
      higher: true,
    },
  );

  const metrics: PlayerPercentileMetric[] = defs.map((d) => {
    const myVal = d.get(me);
    const stats = calculateMetricPercentile(pool.map(d.get), myVal, d.higher);
    return {
      key: d.key,
      label: d.label,
      valueLabel: d.fmt(myVal, me),
      ...stats,
    };
  });

  return {
    year,
    playerType: 'PITCHER',
    qualificationNote: `${year} 시즌 ${Math.round(minOuts / 3)}이닝 이상 투수 ${pool.length}명 대비 백분위`,
    metrics,
  };
}

/**
 * 선수 한 명의 커리어를 만든다.
 *
 * 네이버에 선수 개인 상세 API 가 없으므로(403) 2008년부터 올해까지 연도별
 * 선수 목록을 타자·투수 양쪽으로 받아 `playerId` 로 걸러낸다. 호출이 38회라
 * 많아 보이지만 한 번에 0.1초 남짓이고, 끝난 시즌은 일주일 캐시한다.
 */
export async function fetchPlayerCareer(playerId: string): Promise<PlayerCareer | null> {
  const thisYear = new Date().getFullYear();
  const years: number[] = [];
  for (let y = FIRST_SEASON; y <= thisYear; y += 1) years.push(y);

  const jobs = years.flatMap((y) =>
    (['HITTER', 'PITCHER'] as const).map((t) =>
      fetchSeason(y, t, y >= thisYear)
        .then((allRows) => ({
          year: y,
          type: t,
          allRows,
          rows: allRows.filter((r) => String(r.playerId) === playerId),
        }))
        .catch(() => ({ year: y, type: t, allRows: [] as Raw[], rows: [] as Raw[] })),
    ),
  );
  const results = await Promise.all(jobs);

  const battingRaw: Raw[] = [];
  const pitchingRaw: Raw[] = [];
  for (const { type, rows } of results) {
    (type === 'HITTER' ? battingRaw : pitchingRaw).push(...rows);
  }
  if (battingRaw.length === 0 && pitchingRaw.length === 0) return null;

  const batting = battingRaw.map(toBatting).sort((a, b) => a.year - b.year);
  const pitching = pitchingRaw.map(toPitching).sort((a, b) => a.year - b.year);

  // 시대 보정. 뛴 시즌 범위만 받으면 되므로 커리어가 짧으면 호출도 적다.
  const seasons = [...batting, ...pitching].map((r) => r.year);
  const league = await fetchLeagueContext(Math.min(...seasons), Math.max(...seasons)).catch(
    () => new Map(),
  );
  for (const r of pitching) r.eraPlus = eraPlus([r], league);
  for (const r of batting) r.opsPlus = opsPlus(r.obp, r.slg, [r], league);

  // 가장 최근 시즌 기록에서 신상과 리그 백분위 리포트를 만든다.
  const isPrimaryPitcher = pitching.length > batting.length;
  const primaryType: 'HITTER' | 'PITCHER' = isPrimaryPitcher ? 'PITCHER' : 'HITTER';
  const latestPrimaryYear = isPrimaryPitcher
    ? pitching[pitching.length - 1]?.year
    : batting[batting.length - 1]?.year;
  const latestPoolJob = results.find(
    (j) => j.year === latestPrimaryYear && j.type === primaryType,
  );
  const latestPercentiles =
    latestPrimaryYear && latestPoolJob
      ? buildSeasonPercentileReport(
          latestPrimaryYear,
          primaryType,
          latestPoolJob.allRows,
          playerId,
        )
      : null;

  const latest = [...battingRaw, ...pitchingRaw].sort((a, b) => num(b.year) - num(a.year))[0];
  let profile: Raw = {};
  try {
    profile = JSON.parse(String(latest?.profile ?? '{}'));
  } catch {
    profile = {};
  }

  const team = findTeam(String(profile.teamCode ?? ''), String(latest?.teamName ?? ''));

  const bTotal = battingTotal(batting);
  const pTotal = pitchingTotal(pitching);
  if (pTotal) pTotal.eraPlus = eraPlus(pitching, league);
  if (bTotal) bTotal.opsPlus = opsPlus(bTotal.obp, bTotal.slg, batting, league);

  const playerName = String(latest?.playerName ?? profile.name ?? '');
  const resolvedPos = isPrimaryPitcher
    ? '투수'
    : resolveHitterPosition(playerName, latest?.profile, latestPrimaryYear, playerId);
  const pitcherScouting =
    pitching.length > 0 ? getPitcherScoutingReport(playerId, playerName) : null;

  return {
    playerId,
    name: playerName,
    position: resolvedPos,
    backNumber: String(profile.backNumber ?? latest?.backNumber ?? ''),
    teamName: String(profile.teamName ?? latest?.teamName ?? ''),
    teamCode: team?.code ?? '',
    height: num(latest?.height),
    weight: num(latest?.weight),
    isRetired: String(latest?.isRetire ?? 'N') === 'Y',
    batting,
    pitching,
    battingTotal: bTotal,
    pitchingTotal: pTotal,
    hasPreAdvancedSeasons: [...batting, ...pitching].some((r) => r.year < ADVANCED_FROM),
    latestPercentiles,
    pitcherScouting,
  };
}
