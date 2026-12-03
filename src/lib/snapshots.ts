import seasonsData from '@/data/snapshots/seasons-2008-2026.json';
import leagueTrendsData from '@/data/snapshots/league-trends.json';
import allTimeRecordsData from '@/data/snapshots/all-time-records.json';
import teamHistoriesData from '@/data/snapshots/team-histories.json';
import type { SeasonRecords } from '@/types/season';
import type { LeagueTrendsReport } from '@/lib/league-trends';
import type { AllTimeRecordsReport } from '@/lib/all-time-records';
import type { TeamFranchiseHistory } from '@/lib/team-history';
import type { TeamCode } from '@/lib/team-assets';

/**
 * 2026 KBO 시즌은 2026-11-08 한국시리즈로 완전히 종료되었으므로,
 * 2008~2026 공식 확정 기록을 정적 스냅샷으로 내장해 배포 환경(Vercel)에서
 * 외부 API 지연·해외 클라우드 IP 차단 없이 30ms 이내로 즉시 응답한다.
 * 2027 시즌이 시작되면 2027+ 데이터는 자동으로 실시간 네이버 API를 조회한다.
 */
export const SNAPSHOT_MAX_YEAR = 2026;

const seasonsMap = seasonsData as unknown as Record<string, SeasonRecords>;
const teamHistoriesMap = teamHistoriesData as unknown as Record<string, TeamFranchiseHistory>;

export function getSeasonSnapshot(year: number): SeasonRecords | null {
  return seasonsMap[String(year)] ?? null;
}

export function getLeagueTrendsSnapshot(): LeagueTrendsReport {
  return leagueTrendsData as unknown as LeagueTrendsReport;
}

export function getAllTimeRecordsSnapshot(): AllTimeRecordsReport {
  return allTimeRecordsData as unknown as AllTimeRecordsReport;
}

export function getTeamHistorySnapshot(teamCode: TeamCode): TeamFranchiseHistory | null {
  return teamHistoriesMap[teamCode] ?? null;
}
