import { getSeasonSnapshot, SNAPSHOT_MAX_YEAR } from '@/lib/snapshots';
import { POSTSEASON_BY_YEAR } from '@/lib/postseason-2026';
import { findTeam, TEAM_ASSETS, TeamCode } from '@/lib/team-assets';
import { ADVANCED_FROM } from '@/types/player-career';

/**
 * 구단 단일 시즌의 타자 WAR · 투수 WAR · 합계 WAR 및 역대 순위 레코드.
 * 네이버·KBO 공식 타자·투수 WAR이 동시 공개된 2017년부터 집계한다.
 */
export interface TeamSeasonWarRow {
  year: number;
  teamCode: TeamCode;
  teamName: string;
  /** 그 시즌 당시의 구단 약칭 (예: 2019 SK, 2018 넥센, 2022 SSG) */
  seasonShortName: string;
  regularRank: number;
  finalRank: number;
  isChampion: boolean;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  batterWar: number;
  pitcherWar: number;
  totalWar: number;
  /** 해당 연도 10개 구단 중 팀 총 WAR 순위 (1~10) */
  leagueWarRank: number;
  /** 공개 전 기간(2017~2026, 100개 팀-시즌) 중 총 WAR 종합 순위 */
  allTimeRank: number;
  /** 공개 전 기간 중 타자 WAR 종합 순위 */
  batterAllTimeRank: number;
  /** 공개 전 기간 중 투수 WAR 종합 순위 */
  pitcherAllTimeRank: number;
}

export interface TeamWarReport {
  fromYear: number;
  toYear: number;
  totalTeamSeasons: number;
  teamCode: TeamCode;
  teamName: string;
  shortName: string;
  /** 현재 구단의 연도별 팀 WAR 목록 (최신 연도 내림차순) */
  teamSeasons: TeamSeasonWarRow[];
  /** 현재 구단 역대 최고 총 WAR 시즌 */
  teamPeak: TeamSeasonWarRow | null;
  /** 현재 구단 역대 최고 타자 WAR 시즌 */
  teamPeakBatter: TeamSeasonWarRow | null;
  /** 현재 구단 역대 최고 투수 WAR 시즌 */
  teamPeakPitcher: TeamSeasonWarRow | null;
  /** KBO 전체 구단·연도 합산 팀 WAR 종합 랭킹 (총 WAR 내림차순) */
  allTimeRankings: TeamSeasonWarRow[];
}

const round2 = (n: number) => Number(n.toFixed(2));

let cachedAllTeamSeasonWars: TeamSeasonWarRow[] | null = null;

/**
 * 2017~2026 공식 스냅샷에서 모든 구단·연도의 타자 WAR, 투수 WAR, 합계 WAR을 계산하고
 * 당해 연도 순위 및 역대 종합 순위를 부여한다.
 */
export function buildAllTeamSeasonWars(
  fromYear = ADVANCED_FROM,
  toYear = SNAPSHOT_MAX_YEAR,
): TeamSeasonWarRow[] {
  if (fromYear === ADVANCED_FROM && toYear === SNAPSHOT_MAX_YEAR && cachedAllTeamSeasonWars) {
    return cachedAllTeamSeasonWars;
  }

  const rawRows: TeamSeasonWarRow[] = [];

  for (let year = fromYear; year <= toYear; year += 1) {
    const snap = getSeasonSnapshot(year);
    if (!snap || snap.teams.length === 0) continue;

    // 팀 코드별 타자·투수 WAR 합산
    const batterWarByTeam = new Map<TeamCode, number>();
    const pitcherWarByTeam = new Map<TeamCode, number>();

    for (const h of snap.hitters) {
      const code = findTeam(h.team)?.code;
      if (!code) continue;
      batterWarByTeam.set(code, (batterWarByTeam.get(code) ?? 0) + (Number.isFinite(h.war) ? h.war : 0));
    }
    for (const p of snap.pitchers) {
      const code = findTeam(p.team)?.code;
      if (!code) continue;
      pitcherWarByTeam.set(code, (pitcherWarByTeam.get(code) ?? 0) + (Number.isFinite(p.war) ? p.war : 0));
    }

    const ps = POSTSEASON_BY_YEAR[year];
    const yearRows: TeamSeasonWarRow[] = [];

    for (const t of snap.teams) {
      const resolved = findTeam(t.teamCode, t.shortName, t.teamName);
      if (!resolved) continue;
      const code = resolved.code;
      const batterWar = round2(batterWarByTeam.get(code) ?? 0);
      const pitcherWar = round2(pitcherWarByTeam.get(code) ?? 0);
      const totalWar = round2(batterWar + pitcherWar);

      yearRows.push({
        year,
        teamCode: code,
        teamName: resolved.name,
        seasonShortName: t.shortName || resolved.shortName,
        regularRank: t.rank,
        finalRank: t.finalRank || t.rank,
        isChampion: ps ? ps.champion === code : t.finalRank === 1,
        wins: t.wins,
        losses: t.losses,
        draws: t.draws,
        winRate: t.winRate,
        batterWar,
        pitcherWar,
        totalWar,
        leagueWarRank: 0,
        allTimeRank: 0,
        batterAllTimeRank: 0,
        pitcherAllTimeRank: 0,
      });
    }

    // 당해 연도 팀 WAR 순위 부여
    [...yearRows]
      .sort((a, b) => b.totalWar - a.totalWar || b.winRate - a.winRate)
      .forEach((row, idx) => {
        row.leagueWarRank = idx + 1;
      });

    rawRows.push(...yearRows);
  }

  // 전체 기간 종합 순위 (총 WAR / 타자 WAR / 투수 WAR) 부여
  const byTotal = [...rawRows].sort(
    (a, b) => b.totalWar - a.totalWar || b.winRate - a.winRate || b.year - a.year,
  );
  byTotal.forEach((row, idx) => {
    row.allTimeRank = idx + 1;
  });

  [...rawRows]
    .sort((a, b) => b.batterWar - a.batterWar || b.totalWar - a.totalWar)
    .forEach((row, idx) => {
      row.batterAllTimeRank = idx + 1;
    });

  [...rawRows]
    .sort((a, b) => b.pitcherWar - a.pitcherWar || b.totalWar - a.totalWar)
    .forEach((row, idx) => {
      row.pitcherAllTimeRank = idx + 1;
    });

  if (fromYear === ADVANCED_FROM && toYear === SNAPSHOT_MAX_YEAR) {
    cachedAllTeamSeasonWars = byTotal;
  }

  return byTotal;
}

/**
 * 특정 구단의 연도별 팀 WAR 리포트와 KBO 전체 팀-시즌 WAR 역대 종합 랭킹을 반환한다.
 */
export function buildTeamWarReport(teamCode: TeamCode): TeamWarReport {
  const allTimeRankings = buildAllTeamSeasonWars(ADVANCED_FROM, SNAPSHOT_MAX_YEAR);
  const asset = TEAM_ASSETS[teamCode];

  const teamSeasons = allTimeRankings
    .filter((r) => r.teamCode === teamCode)
    .sort((a, b) => b.year - a.year);

  const teamPeak =
    teamSeasons.length > 0
      ? [...teamSeasons].sort((a, b) => b.totalWar - a.totalWar)[0]
      : null;
  const teamPeakBatter =
    teamSeasons.length > 0
      ? [...teamSeasons].sort((a, b) => b.batterWar - a.batterWar)[0]
      : null;
  const teamPeakPitcher =
    teamSeasons.length > 0
      ? [...teamSeasons].sort((a, b) => b.pitcherWar - a.pitcherWar)[0]
      : null;

  return {
    fromYear: ADVANCED_FROM,
    toYear: SNAPSHOT_MAX_YEAR,
    totalTeamSeasons: allTimeRankings.length,
    teamCode,
    teamName: asset.name,
    shortName: asset.shortName,
    teamSeasons,
    teamPeak,
    teamPeakBatter,
    teamPeakPitcher,
    allTimeRankings,
  };
}
