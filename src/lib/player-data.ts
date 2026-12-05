import { fetchNaverJson } from '@/lib/naver';
import { resolveHitterPosition } from '@/lib/player-positions';
import { getSeasonSnapshot, SNAPSHOT_MAX_YEAR } from '@/lib/snapshots';
import { findTeam } from '@/lib/team-assets';
import { BatterLeader, PitcherLeader, PlayerSearchResult } from '@/types/kbo';

const NAVER_PLAYER_STATS_URL =
  'https://api-gw.sports.naver.com/statistics/categories/kbo/seasons/2026/players';

const TEAM_NAMES: Record<string, string> = {
  OB: '두산 베어스',
  HT: 'KIA 타이거즈',
  HH: '한화 이글스',
  LT: '롯데 자이언츠',
  SS: '삼성 라이온즈',
  SK: 'SSG 랜더스',
  LG: 'LG 트윈스',
  KT: 'KT 위즈',
  WO: '키움 히어로즈',
  NC: 'NC 다이노스',
};

const TEAM_CODES: Record<string, string> = {
  OB: 'DOOSAN',
  HT: 'KIA',
  HH: 'HANWHA',
  LT: 'LOTTE',
  SS: 'SAMSUNG',
  SK: 'SSG',
  LG: 'LG',
  KT: 'KT',
  WO: 'KIWOOM',
  NC: 'NC',
};

interface NaverSeasonPlayerStat {
  ranking: number | null;
  playerId: string;
  playerName: string;
  profile?: string;
  teamId: string;
  teamName: string;
  teamShortName: string;
  year: number;
  pitcherEra?: number;
  pitcherWin?: number;
  pitcherLose?: number;
  pitcherSave?: number;
  pitcherHold?: number;
  pitcherGameCount?: number;
  pitcherInning?: string;
  pitcherKk?: number;
  pitcherWhip?: number;
  pitcherWar?: number;
  hitterHra?: number;
  hitterRbi?: number;
  hitterRun?: number;
  hitterHr?: number;
  hitterHit?: number;
  hitterGameCount?: number;
  hitterAb?: number;
  hitterSb?: number;
  hitterObp?: number;
  hitterSlg?: number;
  hitterOps?: number;
  hitterWar?: number;
}

interface NaverPlayersResponse {
  success: boolean;
  result?: {
    page: number;
    pageSize: number;
    seasonPlayerStats: NaverSeasonPlayerStat[];
  };
}

export interface LivePlayerData {
  pitchers: PitcherLeader[];
  batters: BatterLeader[];
  searchPlayers: PlayerSearchResult[];
  sourceUpdatedAt: string;
}

const formatAverage = (value = 0) => value.toFixed(3).replace(/^0/, '');
const formatDecimal = (value = 0, digits = 2) => value.toFixed(digits);

const parsePosition = (profile?: string, fallback = '선수') => {
  if (!profile) return fallback;
  try {
    const parsed = JSON.parse(profile) as { position?: string };
    return parsed.position || fallback;
  } catch {
    return fallback;
  }
};

const fullTeamName = (player: NaverSeasonPlayerStat) =>
  TEAM_NAMES[player.teamId] ?? player.teamName ?? player.teamShortName;

/**
 * pageSize 를 주지 않으면 네이버가 상위 50명만 준다. 그러면 검색 색인에 리더보드
 * 상위권만 들어가서 양현종처럼 성적이 중간인 선수가 아예 검색되지 않는다.
 */
async function fetchPlayerType(playerType: 'PITCHER' | 'HITTER') {
  const json = await fetchNaverJson<NaverPlayersResponse>(
    `${NAVER_PLAYER_STATS_URL}?playerType=${playerType}&pageSize=500`,
    { noStore: true },
  );
  const players = json.result?.seasonPlayerStats;
  if (!json.success || !Array.isArray(players) || players.length === 0) {
    throw new Error(`Naver player stats response is empty: ${playerType}`);
  }
  return players;
}

let cachedSnapshotPlayerData: LivePlayerData | null = null;

function buildPlayerDataFromSnapshot(year: number): LivePlayerData | null {
  if (year === SNAPSHOT_MAX_YEAR && cachedSnapshotPlayerData) {
    return cachedSnapshotPlayerData;
  }
  const snap = getSeasonSnapshot(year);
  if (!snap) return null;

  const teamInfoOf = (shortOrCode: string) => {
    const asset = findTeam(shortOrCode);
    return {
      name: asset?.name ?? shortOrCode,
      code: asset?.code ?? shortOrCode,
    };
  };

  const pitchers: PitcherLeader[] = snap.pitchers
    .filter((p) => p.qualified || p.rank > 0)
    .map((p, index) => ({
      rank: p.rank || index + 1,
      playerId: p.playerId,
      name: p.name,
      team: teamInfoOf(p.team).name,
      era: p.era,
      wins: p.wins,
      losses: p.losses,
      saves: p.saves,
      strikeouts: p.strikeouts,
      whip: p.whip,
      war: p.war,
    }));

  const batters: BatterLeader[] = snap.hitters
    .filter((b) => b.qualified || b.rank > 0)
    .map((b, index) => ({
      rank: b.rank || index + 1,
      playerId: b.playerId,
      name: b.name,
      team: teamInfoOf(b.team).name,
      avg: b.avg,
      homeRuns: b.homeRuns,
      rbi: b.rbi,
      ops: b.ops,
      war: b.war,
    }));

  const searchPlayers: PlayerSearchResult[] = [
    ...snap.hitters.map((player) => {
      const t = teamInfoOf(player.team);
      return {
        id: `batter-${player.playerId}`,
        playerId: player.playerId,
        name: player.name,
        team: t.name,
        teamCode: t.code,
        position: resolveHitterPosition(player.name, player.position, year, player.playerId),
        playerType: 'BATTER' as const,
        seasonYear: year,
        stats: [
          { label: '경기', value: String(player.games) },
          { label: '타율', value: formatAverage(player.avg) },
          { label: '안타', value: String(player.hits) },
          { label: '홈런', value: String(player.homeRuns) },
          { label: '타점', value: String(player.rbi) },
          { label: '도루', value: String(player.steals) },
          { label: '출루율', value: formatAverage(player.obp) },
          { label: '장타율', value: formatAverage(player.slg) },
          { label: 'OPS', value: formatDecimal(player.ops, 3) },
          { label: 'WAR', value: formatDecimal(player.war, 2) },
        ],
      };
    }),
    ...snap.pitchers.map((player) => {
      const t = teamInfoOf(player.team);
      return {
        id: `pitcher-${player.playerId}`,
        playerId: player.playerId,
        name: player.name,
        team: t.name,
        teamCode: t.code,
        position: '투수',
        playerType: 'PITCHER' as const,
        seasonYear: year,
        stats: [
          { label: '경기', value: String(player.games) },
          { label: '이닝', value: player.innings || '0' },
          { label: 'ERA', value: formatDecimal(player.era) },
          { label: '승', value: String(player.wins) },
          { label: '패', value: String(player.losses) },
          { label: '세이브', value: String(player.saves) },
          { label: '홀드', value: String(player.holds) },
          { label: '탈삼진', value: String(player.strikeouts) },
          { label: 'WHIP', value: formatDecimal(player.whip) },
          { label: 'WAR', value: formatDecimal(player.war, 2) },
        ],
      };
    }),
  ];

  const data: LivePlayerData = {
    pitchers,
    batters,
    searchPlayers,
    sourceUpdatedAt: '2026-11-08T23:59:59+09:00',
  };
  if (year === SNAPSHOT_MAX_YEAR) {
    cachedSnapshotPlayerData = data;
  }
  return data;
}

export async function fetchLivePlayerData(): Promise<LivePlayerData> {
  // 2026 시즌은 공식 확정 스냅샷에서 즉시 반환 (Vercel 클라우드 IP 타임아웃 원천 방지)
  const fromSnap = buildPlayerDataFromSnapshot(SNAPSHOT_MAX_YEAR);
  if (fromSnap) return fromSnap;

  const [rawPitchers, rawBatters] = await Promise.all([
    fetchPlayerType('PITCHER'),
    fetchPlayerType('HITTER'),
  ]);

  // 리더보드에는 순위가 매겨진 선수만 넣는다. 규정 이닝·타석을 못 채운 선수는
  // ranking 이 없는데, 그대로 섞으면 8경기 1안타가 1위로 올라온다.
  const rankedPitchers = rawPitchers.filter((p) => (p.ranking ?? 0) > 0);
  const rankedBatters = rawBatters.filter((p) => (p.ranking ?? 0) > 0);

  const pitchers: PitcherLeader[] = rankedPitchers.map((player, index) => ({
    rank: player.ranking ?? index + 1,
    playerId: player.playerId,
    name: player.playerName,
    team: fullTeamName(player),
    era: player.pitcherEra ?? 0,
    wins: player.pitcherWin ?? 0,
    losses: player.pitcherLose ?? 0,
    saves: player.pitcherSave ?? 0,
    strikeouts: player.pitcherKk ?? 0,
    whip: player.pitcherWhip ?? 0,
    war: player.pitcherWar ?? 0,
  }));

  const batters: BatterLeader[] = rankedBatters.map((player, index) => ({
    rank: player.ranking ?? index + 1,
    playerId: player.playerId,
    name: player.playerName,
    team: fullTeamName(player),
    avg: player.hitterHra ?? 0,
    homeRuns: player.hitterHr ?? 0,
    rbi: player.hitterRbi ?? 0,
    ops: player.hitterOps ?? 0,
    war: player.hitterWar ?? 0,
  }));

  const searchPlayers: PlayerSearchResult[] = [
    ...rawBatters.map((player) => ({
      id: `batter-${player.playerId}`,
      playerId: player.playerId,
      name: player.playerName,
      team: fullTeamName(player),
      teamCode: TEAM_CODES[player.teamId] ?? player.teamId,
      position: resolveHitterPosition(player.playerName, player.profile, player.year, player.playerId),
      playerType: 'BATTER' as const,
      seasonYear: player.year,
      stats: [
        { label: '경기', value: String(player.hitterGameCount ?? 0) },
        { label: '타율', value: formatAverage(player.hitterHra) },
        { label: '안타', value: String(player.hitterHit ?? 0) },
        { label: '홈런', value: String(player.hitterHr ?? 0) },
        { label: '타점', value: String(player.hitterRbi ?? 0) },
        { label: '도루', value: String(player.hitterSb ?? 0) },
        { label: '출루율', value: formatAverage(player.hitterObp) },
        { label: '장타율', value: formatAverage(player.hitterSlg) },
        { label: 'OPS', value: formatDecimal(player.hitterOps, 3) },
        { label: 'WAR', value: formatDecimal(player.hitterWar, 2) },
      ],
    })),
    ...rawPitchers.map((player) => ({
      id: `pitcher-${player.playerId}`,
      playerId: player.playerId,
      name: player.playerName,
      team: fullTeamName(player),
      teamCode: TEAM_CODES[player.teamId] ?? player.teamId,
      position: parsePosition(player.profile, '투수'),
      playerType: 'PITCHER' as const,
      seasonYear: player.year,
      stats: [
        { label: '경기', value: String(player.pitcherGameCount ?? 0) },
        { label: '이닝', value: player.pitcherInning ?? '0' },
        { label: 'ERA', value: formatDecimal(player.pitcherEra) },
        { label: '승', value: String(player.pitcherWin ?? 0) },
        { label: '패', value: String(player.pitcherLose ?? 0) },
        { label: '세이브', value: String(player.pitcherSave ?? 0) },
        { label: '홀드', value: String(player.pitcherHold ?? 0) },
        { label: '탈삼진', value: String(player.pitcherKk ?? 0) },
        { label: 'WHIP', value: formatDecimal(player.pitcherWhip) },
        { label: 'WAR', value: formatDecimal(player.pitcherWar, 2) },
      ],
    })),
  ];

  return {
    pitchers,
    batters,
    searchPlayers,
    sourceUpdatedAt: new Date().toISOString(),
  };
}
