import { fetchNaverJson, REVALIDATE } from '@/lib/naver';
import { resolveHitterPosition } from '@/lib/player-positions';
import { getSeasonSnapshot, SNAPSHOT_MAX_YEAR } from '@/lib/snapshots';
import {
  SeasonHitterRecord,
  SeasonPitcherRecord,
  SeasonRecords,
  SeasonTeamRecord,
} from '@/types/season';

const BASE = 'https://api-gw.sports.naver.com/statistics/categories/kbo/seasons';

type Raw = Record<string, unknown>;

const num = (v: unknown, digits?: number): number => {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return 0;
  return digits === undefined ? n : Number(n.toFixed(digits));
};
const str = (v: unknown): string => (typeof v === 'string' ? v : v == null ? '' : String(v));

async function fetchJson(path: string, revalidate: number) {
  return fetchNaverJson(`${BASE}${path}`, { revalidate });
}

function toTeam(raw: Raw): SeasonTeamRecord {
  return {
    rank: 0, // 아래 rankTeams() 에서 승률로 다시 매긴다
    finalRank: num(raw.ranking),
    teamCode: str(raw.teamId),
    teamName: str(raw.teamName),
    shortName: str(raw.teamShortName) || str(raw.teamName),
    gamesPlayed: num(raw.gameCount),
    wins: num(raw.winGameCount),
    losses: num(raw.loseGameCount),
    draws: num(raw.drawnGameCount),
    winRate: num(raw.wra, 3),
    gameBehind: num(raw.gameBehind, 1),
    streak: str(raw.continuousGameResult),
    lastFive: str(raw.lastFiveGames),
    avg: num(raw.offenseHra, 3),
    ops: num(raw.offenseOps, 3),
    homeRuns: num(raw.offenseHr),
    runs: num(raw.offenseRun),
    steals: num(raw.offenseSb),
    era: num(raw.defenseEra, 2),
    whip: num(raw.defenseWhip, 2),
    strikeouts: num(raw.defenseKk),
    saves: num(raw.defenseSave),
    errors: num(raw.defenseErr),
  };
}

function toHitter(raw: Raw): SeasonHitterRecord {
  const name = str(raw.playerName);
  const year = num(raw.year);
  const playerId = str(raw.playerId);
  return {
    rank: num(raw.ranking),
    qualified: raw.isQualified === true,
    name,
    team: str(raw.teamShortName) || str(raw.teamName),
    playerId,
    position: resolveHitterPosition(name, raw.profile, year || undefined, playerId),
    games: num(raw.hitterGameCount),
    avg: num(raw.hitterHra, 3),
    hits: num(raw.hitterHit),
    homeRuns: num(raw.hitterHr),
    rbi: num(raw.hitterRbi),
    steals: num(raw.hitterSb),
    obp: num(raw.hitterObp, 3),
    slg: num(raw.hitterSlg, 3),
    ops: num(raw.hitterOps, 3),
    wrcPlus: num(raw.hitterWrcPlus, 1),
    war: num(raw.hitterWar, 2),
  };
}

function toPitcher(raw: Raw): SeasonPitcherRecord {
  return {
    rank: num(raw.ranking),
    qualified: raw.isQualified === true,
    name: str(raw.playerName),
    team: str(raw.teamShortName) || str(raw.teamName),
    playerId: str(raw.playerId),
    games: num(raw.pitcherGameCount),
    era: num(raw.pitcherEra, 2),
    wins: num(raw.pitcherWin),
    losses: num(raw.pitcherLose),
    saves: num(raw.pitcherSave),
    holds: num(raw.pitcherHold),
    innings: str(raw.pitcherInning) || '0',
    strikeouts: num(raw.pitcherKk),
    whip: num(raw.pitcherWhip, 2),
    war: num(raw.pitcherWar, 2),
  };
}

/**
 * 네이버의 ranking 은 끝난 시즌이면 포스트시즌까지 반영한 최종 순위다.
 * 2015 시즌을 예로 들면 정규시즌 1위는 삼성(88승 56패)인데 ranking 은 한국시리즈
 * 우승팀 두산(79승 65패)이 1 이다. 정규시즌 표에는 승률 순서가 맞으므로 직접 매긴다.
 * 게임차는 네이버가 계산해 준 값이라 동률일 때 보조 기준으로만 쓴다.
 */
function rankTeams(rows: SeasonTeamRecord[]): SeasonTeamRecord[] {
  return [...rows]
    .sort((a, b) => b.winRate - a.winRate || a.gameBehind - b.gameBehind || b.wins - a.wins)
    .map((row, index) => ({ ...row, rank: index + 1 }));
}

function rankAndKeepAll<T extends { rank: number; qualified: boolean; war: number; games: number }>(
  rows: T[],
): T[] {
  return [...rows].sort((a, b) => {
    if (a.rank > 0 && b.rank > 0) return a.rank - b.rank;
    if (a.rank > 0) return -1;
    if (b.rank > 0) return 1;
    return b.war - a.war || b.games - a.games;
  });
}

/**
 * 한 시즌의 팀·타자·투수 기록을 한 번에 모은다.
 *
 * 지난 시즌은 값이 더 이상 변하지 않으므로 하루, 진행 중인 시즌은 5분 캐시한다.
 * 세 요청 중 일부가 실패해도 나머지는 살려서 돌려준다 — 오래된 시즌은 선수 기록만
 * 비어 있는 경우가 있다.
 */
export async function fetchSeasonRecords(year: number): Promise<SeasonRecords> {
  // 2008~2026은 이미 종료된 공식 확정 시즌이므로 스냅샷으로 즉시 응답한다 (< 1ms).
  if (year <= SNAPSHOT_MAX_YEAR) {
    const snap = getSeasonSnapshot(year);
    if (snap && snap.teams.length > 0) return snap;
  }

  const isCurrent = year >= new Date().getFullYear();
  const revalidate = isCurrent ? REVALIDATE.season : REVALIDATE.archived;

  const [teams, hitters, pitchers] = await Promise.all([
    fetchJson(`/${year}/teams`, revalidate).catch(() => null),
    fetchJson(`/${year}/players?playerType=HITTER&pageSize=500`, revalidate).catch(() => null),
    fetchJson(`/${year}/players?playerType=PITCHER&pageSize=500`, revalidate).catch(() => null),
  ]);

  const teamRows: Raw[] = teams?.result?.seasonTeamStats ?? [];
  const hitterRows: Raw[] = hitters?.result?.seasonPlayerStats ?? [];
  const pitcherRows: Raw[] = pitchers?.result?.seasonPlayerStats ?? [];

  if (teamRows.length === 0) {
    const fallback = getSeasonSnapshot(year);
    if (fallback) return fallback;
  }

  return {
    year,
    teams: rankTeams(teamRows.map(toTeam)),
    hitters: rankAndKeepAll(hitterRows.map(toHitter)),
    pitchers: rankAndKeepAll(pitcherRows.map(toPitcher)),
  };
}
