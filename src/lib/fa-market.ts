import { TEAM_ASSETS, TEAM_CODES, type TeamCode } from './team-assets';

export const FA_AS_OF = '2026-12-03';
export const FA_SOURCES = {
  approved: 'https://koreabaseball.com/MediaNews/Notice/View.aspx?bdSe=12243',
  eligible: 'https://www.koreabaseball.com/MediaNews/Notice/View.aspx?bdSe=12242',
  doosan: 'https://www.koreabaseball.com/MediaNews/News/KboPhoto/View.aspx?bdSe=559551',
  ssg: 'https://www.ssglanders.com/media/news',
  next: 'https://mlbpark.donga.com/mp/b.php?b=kbotown&id=202611200120236316&p=1&pos=reply&query=&reply&select=&shop=&sig=h4aXGg-gh3DRKfX2hdaXGY-Akhlq&site=donga.com&source=&subquery=&subselect=&user=',
} as const;

export type FAGrade = 'A' | 'B' | 'C';
export type FAPositionRole = '포수' | '내야수' | '외야수' | '선발' | '불펜';

export type FAContract = {
  team: TeamCode;
  years: string;
  maxEok: number;
  announced: string;
  source: string;
  /** 계약금·연봉·옵션 등 세부 조건 요약 */
  details?: string;
  /** 실시간 뉴스 합의 엔진으로 자동 감지된 계약인지 여부 */
  liveDetected?: boolean;
  /** 자동 감지 시 동일 조건을 확인한 독립 언론사 수 */
  confirmedOutlets?: number;
};

export type FAPlayerSeasonStats = {
  playerId: string;
  seasonYear: number;
  role: FAPositionRole;
  games: number;
  war: number;
  /** 화면에 한 줄로 표시할 실제 시즌 기록 요약 */
  summaryLine: string;
  /** 핵심 지표 1 (타율 또는 ERA) */
  primaryMetricLabel: '타율' | 'ERA';
  primaryMetricValue: string;
  /** 핵심 지표 2 (OPS 또는 WHIP) */
  secondaryMetricLabel: 'OPS' | 'WHIP';
  secondaryMetricValue: string;
};

export type FAPlayer = {
  name: string;
  team: TeamCode;
  grade: FAGrade;
  contract?: FAContract;
  stats: FAPlayerSeasonStats;
};

export type FANextCandidate = {
  name: string;
  team: TeamCode;
  stats: FAPlayerSeasonStats;
};

export type TeamNeedsProfile = {
  rank: number;
  winRate: number;
  ops: number;
  era: number;
  positionWar: Record<FAPositionRole, number>;
};

export type FADestinationCandidate = {
  team: TeamCode;
  isRetention: boolean;
  probability: number;
  roleWar: number;
  roleWarRank: number;
  rationale: string;
};

export type FADestinationPrediction = {
  team: TeamCode;
  label: string;
  confidence: '보통' | '낮음';
  topCandidates: readonly [FADestinationCandidate, FADestinationCandidate, FADestinationCandidate];
  compensationRule: string;
  reasons: string[];
};

export type FASimulationRoleImpact = {
  role: FAPositionRole;
  beforeWar: number;
  afterWar: number;
  deltaWar: number;
  beforeRank: number;
  afterRank: number;
};

export type FASimulationResult = {
  team: TeamCode;
  retainedPlayers: FAPlayer[];
  externalSignings: FAPlayer[];
  lostOwnPlayers: FAPlayer[];
  externalCountLimitExceeded: boolean;
  addedExternalWar: number;
  lostOwnWar: number;
  netWarDelta: number;
  baseWins: number;
  projectedWins: number;
  roleImpacts: FASimulationRoleImpact[];
  compensationSummary: {
    gradeACount: number;
    gradeBCount: number;
    gradeCCount: number;
    protected20Count: number;
    protected25Count: number;
    items: Array<{ player: FAPlayer; rule: string }>;
  };
};

/**
 * 네이버 KBO 2026 시즌 최종(144경기 완료) 10개 구단 정규시즌 성적 및 포지션별 로스터 WAR 합계.
 * (타자 364명·투수 전원 집계, 80이닝 이상 투수는 선발, 미만은 불펜으로 분류)
 */
export const TEAM_NEEDS_2026: Record<TeamCode, TeamNeedsProfile> = {
  KT: {
    rank: 1,
    winRate: 0.647,
    ops: 0.783,
    era: 4.14,
    // 힐리어드(WAR 6.60) 실제 포지션 외야수·김현수(WAR 2.83) 1루수 반영
    positionWar: { 포수: 1.46, 내야수: 8.92, 외야수: 19.86, 선발: 12.77, 불펜: 10.05 },
  },
  SAMSUNG: {
    rank: 2,
    winRate: 0.589,
    ops: 0.776,
    era: 4.31,
    // 김지찬(WAR 3.38) 실제 포지션 외야수(중견수) 반영
    positionWar: { 포수: 1.47, 내야수: 7.6, 외야수: 16.98, 선발: 9.86, 불펜: 10.57 },
  },
  KIA: {
    rank: 3,
    winRate: 0.556,
    ops: 0.782,
    era: 4.27,
    positionWar: { 포수: 3.04, 내야수: 13.0, 외야수: 10.89, 선발: 11.78, 불펜: 5.21 },
  },
  LG: {
    rank: 4,
    winRate: 0.545,
    ops: 0.752,
    era: 4.81,
    positionWar: { 포수: 0.78, 내야수: 15.5, 외야수: 7.21, 선발: 6.59, 불펜: 7.8 },
  },
  DOOSAN: {
    rank: 5,
    winRate: 0.525,
    ops: 0.731,
    era: 3.86,
    positionWar: { 포수: 3.15, 내야수: 9.0, 외야수: 6.85, 선발: 15.73, 불펜: 6.11 },
  },
  SSG: {
    rank: 6,
    winRate: 0.468,
    ops: 0.736,
    era: 5.16,
    positionWar: { 포수: 1.2, 내야수: 13.43, 외야수: 5.64, 선발: 5.45, 불펜: 2.78 },
  },
  LOTTE: {
    rank: 7,
    winRate: 0.454,
    ops: 0.733,
    era: 4.72,
    positionWar: { 포수: 1.31, 내야수: 9.86, 외야수: 6.22, 선발: 11.14, 불펜: 3.83 },
  },
  NC: {
    rank: 8,
    winRate: 0.451,
    ops: 0.75,
    era: 4.79,
    positionWar: { 포수: 2.62, 내야수: 11.6, 외야수: 6.55, 선발: 8.33, 불펜: -0.83 },
  },
  HANWHA: {
    rank: 9,
    winRate: 0.407,
    ops: 0.776,
    era: 5.26,
    // 문현빈(WAR 3.85) 외야수·김태연(WAR 1.79) 내야수 실제 포지션 반영
    positionWar: { 포수: 3.4, 내야수: 12.42, 외야수: 12.21, 선발: 7.11, 불펜: -1.1 },
  },
  KIWOOM: {
    rank: 10,
    winRate: 0.357,
    ops: 0.684,
    era: 5.3,
    positionWar: { 포수: 1.29, 내야수: 6.14, 외야수: 3.23, 선발: 8.49, 불펜: -1.94 },
  },
};

export const GRADE_COMPENSATION_RULES: Record<FAGrade, string> = {
  A: 'A등급 · 타 구단 영입 시 보호선수 20인 외 1명 + 전년도 연봉 200%(또는 연봉 300%) 보상',
  B: 'B등급 · 타 구단 영입 시 보호선수 25인 외 1명 + 전년도 연봉 100%(또는 연봉 200%) 보상',
  C: 'C등급 · 보상선수 없이 전년도 연봉 150% 금전 보상만 적용 (이적 장벽 가장 낮음)',
};

const PLAYER_STATS_2026: Record<string, FAPlayerSeasonStats> = {
  // 2027 FA 승인 선수 22명 (2026 시즌 144경기 최종 공식 기록)
  원태인: {
    playerId: '69446',
    seasonYear: 2026,
    role: '선발',
    games: 26,
    war: 3.1,
    primaryMetricLabel: 'ERA',
    primaryMetricValue: '4.52',
    secondaryMetricLabel: 'WHIP',
    secondaryMetricValue: '1.39',
    summaryLine: '26경기 145 1/3이닝 · 7승 9패 · ERA 4.52 · WHIP 1.39 · WAR 3.10',
  },
  전병우: {
    playerId: '65586',
    seasonYear: 2026,
    role: '내야수',
    games: 118,
    war: 1.26,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.238',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.764',
    summaryLine: '118경기 타율 .238 · 12홈런 54타점 · OPS 0.764 · WAR 1.26',
  },
  구자욱: {
    playerId: '62404',
    seasonYear: 2026,
    role: '외야수',
    games: 114,
    war: 6.14,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.371',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '1.039',
    summaryLine: '114경기 타율 .371(1위) · 15홈런 102타점 · OPS 1.039 · WAR 6.14',
  },
  김민수: {
    playerId: '65048',
    seasonYear: 2026,
    role: '불펜',
    games: 39,
    war: 0.02,
    primaryMetricLabel: 'ERA',
    primaryMetricValue: '5.70',
    secondaryMetricLabel: 'WHIP',
    secondaryMetricValue: '1.55',
    summaryLine: '39경기 42 2/3이닝 · 2승 3패 1세이브 3홀드 · ERA 5.70 · WHIP 1.55 · WAR 0.02',
  },
  한승혁: {
    playerId: '61666',
    seasonYear: 2026,
    role: '불펜',
    games: 35,
    war: -0.19,
    primaryMetricLabel: 'ERA',
    primaryMetricValue: '6.68',
    secondaryMetricLabel: 'WHIP',
    secondaryMetricValue: '1.89',
    summaryLine: '35경기 32 1/3이닝 · 3승 2패 10홀드 · ERA 6.68 · WHIP 1.89 · WAR -0.19',
  },
  김상수: {
    playerId: '79402',
    seasonYear: 2026,
    role: '내야수',
    games: 131,
    war: 1.75,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.282',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.704',
    summaryLine: '131경기 타율 .282 · 1홈런 41타점 · OPS 0.704 · WAR 1.75',
  },
  오윤석: {
    playerId: '64504',
    seasonYear: 2026,
    role: '내야수',
    games: 113,
    war: 0.28,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.285',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.701',
    summaryLine: '113경기 타율 .285 · 1홈런 28타점 · OPS 0.701 · WAR 0.28',
  },
  김민혁: {
    playerId: '64004',
    seasonYear: 2026,
    role: '외야수',
    games: 117,
    war: 0.2,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.285',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.675',
    summaryLine: '117경기 타율 .285 · 1홈런 41타점 · OPS 0.675 · WAR 0.20',
  },
  배정대: {
    playerId: '64166',
    seasonYear: 2026,
    role: '외야수',
    games: 95,
    war: -0.15,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.214',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.589',
    summaryLine: '95경기 타율 .214 · 0홈런 14타점 · OPS 0.589 · WAR -0.15',
  },
  김태군: {
    playerId: '78122',
    seasonYear: 2026,
    role: '포수',
    games: 88,
    war: 0.81,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.252',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.711',
    summaryLine: '88경기 타율 .252 · 6홈런 27타점 · OPS 0.711 · WAR 0.81',
  },
  김호령: {
    playerId: '65653',
    seasonYear: 2026,
    role: '외야수',
    games: 141,
    war: 2.83,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.267',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.712',
    summaryLine: '141경기 타율 .267 · 13홈런 68타점 17도루 · OPS 0.712 · WAR 2.83',
  },
  박동원: {
    playerId: '79365',
    seasonYear: 2026,
    role: '포수',
    games: 128,
    war: 1.24,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.225',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.727',
    summaryLine: '128경기 타율 .225 · 14홈런 56타점 · OPS 0.727 · WAR 1.24',
  },
  홍창기: {
    playerId: '66108',
    seasonYear: 2026,
    role: '외야수',
    games: 128,
    war: 1.17,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.239',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.659',
    summaryLine: '128경기 타율 .239 · 출루율 .375 · 33타점 · OPS 0.659 · WAR 1.17',
  },
  박치국: {
    playerId: '67266',
    seasonYear: 2026,
    role: '불펜',
    games: 56,
    war: -0.01,
    primaryMetricLabel: 'ERA',
    primaryMetricValue: '5.40',
    secondaryMetricLabel: 'WHIP',
    secondaryMetricValue: '1.68',
    summaryLine: '56경기 48 1/3이닝 · 0승 2패 8홀드 · ERA 5.40 · WHIP 1.68 · WAR -0.01',
  },
  양의지: {
    playerId: '76232',
    seasonYear: 2026,
    role: '포수',
    games: 135,
    war: 3.59,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.249',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.797',
    summaryLine: '135경기 타율 .249 · 23홈런 79타점 · OPS 0.797 · WAR 3.59',
  },
  정수빈: {
    playerId: '79231',
    seasonYear: 2026,
    role: '외야수',
    games: 142,
    war: 1.25,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.253',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.681',
    summaryLine: '142경기 타율 .253 · 7홈런 52타점 20도루 · OPS 0.681 · WAR 1.25',
  },
  문승원: {
    playerId: '62869',
    seasonYear: 2026,
    role: '불펜',
    games: 62,
    war: 0.77,
    primaryMetricLabel: 'ERA',
    primaryMetricValue: '3.45',
    secondaryMetricLabel: 'WHIP',
    secondaryMetricValue: '1.42',
    summaryLine: '62경기 62 2/3이닝 · 2승 2패 2세이브 17홀드 · ERA 3.45 · WHIP 1.42 · WAR 0.77',
  },
  오태곤: {
    playerId: '60558',
    seasonYear: 2026,
    role: '외야수',
    games: 106,
    war: 0.11,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.252',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.711',
    summaryLine: '106경기 타율 .252 · 9홈런 34타점 8도루 · OPS 0.711 · WAR 0.11',
  },
  최지훈: {
    playerId: '50854',
    seasonYear: 2026,
    role: '외야수',
    games: 141,
    war: 2.08,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.250',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.716',
    summaryLine: '141경기 타율 .250 · 13홈런 64타점 21도루 · OPS 0.716 · WAR 2.08',
  },
  권희동: {
    playerId: '63963',
    seasonYear: 2026,
    role: '외야수',
    games: 100,
    war: 0.47,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.233',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.680',
    summaryLine: '100경기 타율 .233 · 5홈런 34타점 · OPS 0.680 · WAR 0.47',
  },
  박상원: {
    playerId: '67703',
    seasonYear: 2026,
    role: '불펜',
    games: 56,
    war: 0.65,
    primaryMetricLabel: 'ERA',
    primaryMetricValue: '4.80',
    secondaryMetricLabel: 'WHIP',
    secondaryMetricValue: '1.40',
    summaryLine: '56경기 50 2/3이닝 · 3승 4패 2세이브 11홀드 · ERA 4.80 · WHIP 1.40 · WAR 0.65',
  },
  최재훈: {
    playerId: '78288',
    seasonYear: 2026,
    role: '포수',
    games: 55,
    war: -0.11,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.170',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.462',
    summaryLine: '55경기 타율 .170 · 0홈런 13타점 · OPS 0.462 · WAR -0.11',
  },

  // 2028 FA 예상 후보 34명 (네이버 2026·2025 시즌 최종 공식 기록)
  김진성: {
    playerId: '75867',
    seasonYear: 2026,
    role: '불펜',
    games: 53,
    war: 0.42,
    primaryMetricLabel: 'ERA',
    primaryMetricValue: '4.94',
    secondaryMetricLabel: 'WHIP',
    secondaryMetricValue: '1.58',
    summaryLine: '53경기 47 1/3이닝 · 6승 2패 1세이브 18홀드 · ERA 4.94 · WAR 0.42',
  },
  임찬규: {
    playerId: '61101',
    seasonYear: 2026,
    role: '선발',
    games: 31,
    war: 2.56,
    primaryMetricLabel: 'ERA',
    primaryMetricValue: '4.46',
    secondaryMetricLabel: 'WHIP',
    secondaryMetricValue: '1.34',
    summaryLine: '31경기 169 2/3이닝 · 15승(공동 1위) 7패 · ERA 4.46 · WHIP 1.34 · WAR 2.56',
  },
  이지영: {
    playerId: '79456',
    seasonYear: 2026,
    role: '포수',
    games: 62,
    war: 0.2,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.270',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.649',
    summaryLine: '62경기 타율 .270 · 1홈런 8타점 · OPS 0.649 · WAR 0.20',
  },
  김광현: {
    playerId: '77829',
    seasonYear: 2025,
    role: '선발',
    games: 28,
    war: 1.5,
    primaryMetricLabel: 'ERA',
    primaryMetricValue: '5.00',
    secondaryMetricLabel: 'WHIP',
    secondaryMetricValue: '1.49',
    summaryLine: '2025 시즌 28경기 144이닝 · 10승 10패 · ERA 5.00 · WHIP 1.49 · WAR 1.50',
  },
  김재환: {
    playerId: '78224',
    seasonYear: 2026,
    role: '외야수',
    games: 131,
    war: 1.29,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.217',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.738',
    summaryLine: '131경기 타율 .217 · 24홈런 70타점 · OPS 0.738 · WAR 1.29',
  },
  한유섬: {
    playerId: '62895',
    seasonYear: 2026,
    role: '외야수',
    games: 71,
    war: 0.01,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.213',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.612',
    summaryLine: '71경기 타율 .213 · 3홈런 15타점 · OPS 0.612 · WAR 0.01',
  },
  서진용: {
    playerId: '61895',
    seasonYear: 2026,
    role: '불펜',
    games: 16,
    war: -0.01,
    primaryMetricLabel: 'ERA',
    primaryMetricValue: '4.76',
    secondaryMetricLabel: 'WHIP',
    secondaryMetricValue: '1.53',
    summaryLine: '16경기 17이닝 · ERA 4.76 · WHIP 1.53 · WAR -0.01',
  },
  박성한: {
    playerId: '67893',
    seasonYear: 2026,
    role: '내야수',
    games: 144,
    war: 6.72,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.330',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.854',
    summaryLine: '144경기 타율 .330 · 5홈런 71타점 · OPS 0.854 · WAR 6.72',
  },
  백정현: {
    playerId: '77446',
    seasonYear: 2026,
    role: '불펜',
    games: 30,
    war: -0.38,
    primaryMetricLabel: 'ERA',
    primaryMetricValue: '7.30',
    secondaryMetricLabel: 'WHIP',
    secondaryMetricValue: '1.50',
    summaryLine: '30경기 24 2/3이닝 · 3승 2패 3홀드 · ERA 7.30 · WAR -0.38',
  },
  박세혁: {
    playerId: '62244',
    seasonYear: 2026,
    role: '포수',
    games: 39,
    war: -0.45,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.151',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.381',
    summaryLine: '39경기 타율 .151 · 0홈런 1타점 · OPS 0.381 · WAR -0.45',
  },
  김재윤: {
    playerId: '65062',
    seasonYear: 2026,
    role: '불펜',
    games: 64,
    war: 2.38,
    primaryMetricLabel: 'ERA',
    primaryMetricValue: '3.22',
    secondaryMetricLabel: 'WHIP',
    secondaryMetricValue: '1.07',
    summaryLine: '64경기 64 1/3이닝 · 7승 5패 35세이브(1위) · ERA 3.22 · WHIP 1.07 · WAR 2.38',
  },
  김지찬: {
    playerId: '50458',
    seasonYear: 2026,
    role: '외야수',
    games: 134,
    war: 3.38,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.315',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.756',
    summaryLine: '134경기 타율 .315 · 38타점 22도루 · OPS 0.756 · WAR 3.38',
  },
  박건우: {
    playerId: '79215',
    seasonYear: 2026,
    role: '외야수',
    games: 129,
    war: 3.11,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.301',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.863',
    summaryLine: '129경기 타율 .301 · 20홈런 78타점 9도루 · OPS 0.863 · WAR 3.11',
  },
  박민우: {
    playerId: '62907',
    seasonYear: 2026,
    role: '내야수',
    games: 138,
    war: 5.2,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.320',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.839',
    summaryLine: '138경기 타율 .320 · 7홈런 72타점 50도루(1위) · OPS 0.839 · WAR 5.20',
  },
  도태훈: {
    playerId: '66965',
    seasonYear: 2026,
    role: '내야수',
    games: 77,
    war: 0.01,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.173',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.546',
    summaryLine: '77경기 타율 .173 · 10타점 · OPS 0.546 · WAR 0.01',
  },
  이우성: {
    playerId: '63260',
    seasonYear: 2026,
    role: '외야수',
    games: 123,
    war: 1.58,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.294',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.732',
    summaryLine: '123경기 타율 .294 · 7홈런 53타점 · OPS 0.732 · WAR 1.58',
  },
  주권: {
    playerId: '65060',
    seasonYear: 2026,
    role: '불펜',
    games: 50,
    war: 0.43,
    primaryMetricLabel: 'ERA',
    primaryMetricValue: '4.25',
    secondaryMetricLabel: 'WHIP',
    secondaryMetricValue: '1.42',
    summaryLine: '50경기 53이닝 · 3승 1패 2홀드 · ERA 4.25 · WHIP 1.42 · WAR 0.43',
  },
  배제성: {
    playerId: '65516',
    seasonYear: 2026,
    role: '불펜',
    games: 21,
    war: 1.88,
    primaryMetricLabel: 'ERA',
    primaryMetricValue: '2.92',
    secondaryMetricLabel: 'WHIP',
    secondaryMetricValue: '1.48',
    summaryLine: '21경기 77이닝 · 3승 2패 1홀드 · ERA 2.92 · WHIP 1.48 · WAR 1.88',
  },
  전준우: {
    playerId: '78513',
    seasonYear: 2026,
    role: '외야수',
    games: 74,
    war: -0.96,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.221',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.559',
    summaryLine: '74경기 타율 .221 · 3홈런 16타점 · OPS 0.559 · WAR -0.96',
  },
  노진혁: {
    playerId: '62931',
    seasonYear: 2026,
    role: '내야수',
    games: 89,
    war: -0.35,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.213',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.634',
    summaryLine: '89경기 타율 .213 · 5홈런 27타점 · OPS 0.634 · WAR -0.35',
  },
  유강남: {
    playerId: '61102',
    seasonYear: 2026,
    role: '포수',
    games: 58,
    war: -0.32,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.221',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.586',
    summaryLine: '58경기 타율 .221 · 3홈런 9타점 · OPS 0.586 · WAR -0.32',
  },
  박승욱: {
    playerId: '62802',
    seasonYear: 2026,
    role: '내야수',
    games: 107,
    war: -0.29,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.230',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.589',
    summaryLine: '107경기 타율 .230 · 1홈런 20타점 · OPS 0.589 · WAR -0.29',
  },
  박세웅: {
    playerId: '64021',
    seasonYear: 2026,
    role: '선발',
    games: 27,
    war: 1.82,
    primaryMetricLabel: 'ERA',
    primaryMetricValue: '4.64',
    secondaryMetricLabel: 'WHIP',
    secondaryMetricValue: '1.51',
    summaryLine: '27경기 147 1/3이닝 · 3승 9패 · ERA 4.64 · WHIP 1.51 · WAR 1.82',
  },
  나균안: {
    playerId: '67539',
    seasonYear: 2026,
    role: '선발',
    games: 26,
    war: 2.45,
    primaryMetricLabel: 'ERA',
    primaryMetricValue: '4.27',
    secondaryMetricLabel: 'WHIP',
    secondaryMetricValue: '1.44',
    summaryLine: '26경기 149 2/3이닝 · 6승 11패 · ERA 4.27 · WHIP 1.44 · WAR 2.45',
  },
  나성범: {
    playerId: '62947',
    seasonYear: 2026,
    role: '외야수',
    games: 140,
    war: 5.02,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.303',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.920',
    summaryLine: '140경기 타율 .303 · 31홈런 97타점 · OPS 0.920 · WAR 5.02',
  },
  김선빈: {
    playerId: '78603',
    seasonYear: 2026,
    role: '내야수',
    games: 137,
    war: 2.73,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.285',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.732',
    summaryLine: '137경기 타율 .285 · 1홈런 50타점 · OPS 0.732 · WAR 2.73',
  },
  전상현: {
    playerId: '66609',
    seasonYear: 2026,
    role: '불펜',
    games: 46,
    war: 1.74,
    primaryMetricLabel: 'ERA',
    primaryMetricValue: '2.33',
    secondaryMetricLabel: 'WHIP',
    secondaryMetricValue: '0.80',
    summaryLine: '46경기 46 1/3이닝 · 4승 2패 4세이브 15홀드 · ERA 2.33 · WHIP 0.80 · WAR 1.74',
  },
  양석환: {
    playerId: '64153',
    seasonYear: 2026,
    role: '내야수',
    games: 54,
    war: -0.38,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.217',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.646',
    summaryLine: '54경기 타율 .217 · 6홈런 21타점 · OPS 0.646 · WAR -0.38',
  },
  강승호: {
    playerId: '63123',
    seasonYear: 2026,
    role: '내야수',
    games: 107,
    war: 1.27,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.272',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.768',
    summaryLine: '107경기 타율 .272 · 9홈런 41타점 8도루 · OPS 0.768 · WAR 1.27',
  },
  김인태: {
    playerId: '63257',
    seasonYear: 2026,
    role: '외야수',
    games: 46,
    war: 0.04,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.208',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.654',
    summaryLine: '46경기 타율 .208 · 1홈런 4타점 · OPS 0.654 · WAR 0.04',
  },
  최주환: {
    playerId: '76267',
    seasonYear: 2026,
    role: '내야수',
    games: 93,
    war: 0.0,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.229',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.640',
    summaryLine: '93경기 타율 .229 · 3홈런 30타점 · OPS 0.640 · WAR 0.00',
  },
  안치홍: {
    playerId: '79608',
    seasonYear: 2026,
    role: '내야수',
    games: 117,
    war: 1.19,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.259',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.707',
    summaryLine: '117경기 타율 .259 · 9홈런 53타점 · OPS 0.707 · WAR 1.19',
  },
  김태진: {
    playerId: '64984',
    seasonYear: 2026,
    role: '내야수',
    games: 14,
    war: -0.21,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.111',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.311',
    summaryLine: '14경기 타율 .111 · OPS 0.311 · WAR -0.21',
  },
  임병욱: {
    playerId: '64346',
    seasonYear: 2026,
    role: '외야수',
    games: 83,
    war: 0.62,
    primaryMetricLabel: '타율',
    primaryMetricValue: '.246',
    secondaryMetricLabel: 'OPS',
    secondaryMetricValue: '0.726',
    summaryLine: '83경기 타율 .246 · 11홈런 34타점 · OPS 0.726 · WAR 0.62',
  },
};

// KBO 2027 FA 승인 명단(2026-11-16). 계약은 구단 발표가 확인된 것만 기록한다.
const APPROVED: [TeamCode, string, FAGrade][] = [
  ['SAMSUNG', '원태인', 'A'], ['SAMSUNG', '전병우', 'C'], ['SAMSUNG', '구자욱', 'A'],
  ['KT', '김민수', 'B'], ['KT', '한승혁', 'B'], ['KT', '김상수', 'C'],
  ['KT', '오윤석', 'B'], ['KT', '김민혁', 'A'], ['KT', '배정대', 'A'],
  ['KIA', '김태군', 'B'], ['KIA', '김호령', 'C'],
  ['LG', '박동원', 'B'], ['LG', '홍창기', 'A'],
  ['DOOSAN', '박치국', 'B'], ['DOOSAN', '양의지', 'C'], ['DOOSAN', '정수빈', 'B'],
  ['SSG', '문승원', 'C'], ['SSG', '오태곤', 'C'], ['SSG', '최지훈', 'B'],
  ['NC', '권희동', 'B'],
  ['HANWHA', '박상원', 'A'], ['HANWHA', '최재훈', 'B'],
];

const CONTRACTS: Record<string, FAContract> = {
  양의지: { team: 'DOOSAN', years: '2년', maxEok: 55, announced: '2026-11-17', source: FA_SOURCES.doosan },
  오태곤: { team: 'SSG', years: '3년', maxEok: 11, announced: '2026-11-17', source: FA_SOURCES.ssg },
  최지훈: { team: 'SSG', years: '4년', maxEok: 67, announced: '2026-11-18', source: FA_SOURCES.ssg },
  문승원: { team: 'SSG', years: '2+1년', maxEok: 15, announced: '2026-11-22', source: FA_SOURCES.ssg },
  구자욱: {
    team: 'SSG',
    years: '8년',
    maxEok: 308,
    announced: '2026-12-03',
    source: FA_SOURCES.ssg,
    details: '계약금 150억 · 연봉 129억 · 옵션 29억 (KBO 역대 최고액)',
  },
};

export const FA_2027: FAPlayer[] = APPROVED.map(([team, name, grade]) => ({
  team,
  name,
  grade,
  contract: CONTRACTS[name],
  stats: PLAYER_STATS_2026[name],
}));

// 2028년 대상은 KBO가 아직 공시하지 않았다. 아래는 비공식 예상 목록이며
// 2027년 출전일수, 계약 옵션, 은퇴·이적 등에 따라 달라질 수 있다.
const NEXT_CANDIDATES: [TeamCode, string][] = [
  ['LG', '김진성'], ['LG', '임찬규'],
  ['SSG', '이지영'], ['SSG', '김광현'], ['SSG', '김재환'], ['SSG', '한유섬'], ['SSG', '서진용'], ['SSG', '박성한'],
  ['SAMSUNG', '백정현'], ['SAMSUNG', '박세혁'], ['SAMSUNG', '김재윤'], ['SAMSUNG', '김지찬'],
  ['NC', '박건우'], ['NC', '박민우'], ['NC', '도태훈'], ['NC', '이우성'],
  ['KT', '주권'], ['KT', '배제성'],
  ['LOTTE', '전준우'], ['LOTTE', '노진혁'], ['LOTTE', '유강남'], ['LOTTE', '박승욱'], ['LOTTE', '박세웅'], ['LOTTE', '나균안'],
  ['KIA', '나성범'], ['KIA', '김선빈'], ['KIA', '전상현'],
  ['DOOSAN', '양석환'], ['DOOSAN', '강승호'], ['DOOSAN', '김인태'],
  ['KIWOOM', '최주환'], ['KIWOOM', '안치홍'], ['KIWOOM', '김태진'], ['KIWOOM', '임병욱'],
];

export const FA_2028_CANDIDATES: FANextCandidate[] = NEXT_CANDIDATES.map(([team, name]) => ({
  team,
  name,
  stats: PLAYER_STATS_2026[name],
}));

/** 특정 포지션에서 해당 구단의 2026 WAR 순위(1위=가장 높음, 10위=가장 취약)를 구한다. */
export function positionWarRank(team: TeamCode, role: FAPositionRole): number {
  const target = TEAM_NEEDS_2026[team].positionWar[role];
  const sorted = [...TEAM_CODES].sort(
    (a, b) => TEAM_NEEDS_2026[b].positionWar[role] - TEAM_NEEDS_2026[a].positionWar[role],
  );
  return sorted.indexOf(team) + 1;
}

/**
 * 유료 LLM API 호출 없이 네이버 2026 실제 성적·10개 구단 포지션별 WAR 결손도·FA 보상 등급을
 * 결합해 상위 3개 예상 행선지 구단과 적합도 확률(%)을 계산하는 다요인 통계 모델.
 */
export function predictDestination(player: FAPlayer): FADestinationPrediction | null {
  if (player.contract) return null;

  const { role, war, summaryLine } = player.stats;
  const roleWars = TEAM_CODES.map((code) => TEAM_NEEDS_2026[code].positionWar[role]);
  const meanRoleWar = roleWars.reduce((a, b) => a + b, 0) / roleWars.length;
  const maxRoleWar = Math.max(...roleWars);
  const minRoleWar = Math.min(...roleWars);
  const span = Math.max(1, maxRoleWar - minRoleWar);

  // 등급별 타 구단 이적 장벽 (A등급이 가장 높고 C등급은 보호선수 보상이 없어 장벽이 낮다)
  const transferPenalty = player.grade === 'A' ? 1.05 : player.grade === 'B' ? 0.65 : 0.25;

  const rawScores = TEAM_CODES.map((code) => {
    const profile = TEAM_NEEDS_2026[code];
    const teamRoleWar = profile.positionWar[role];
    const isOrig = code === player.team;

    // 1. 포지션 결손도(수요): 리그 최강 대비 해당 구단의 포지션 WAR가 낮을수록 0~1.4점 상승
    const deficitScore = ((maxRoleWar - teamRoleWar) / span) * 1.35;

    // 2. 투·타 팀 보조 지표: 투수면 팀 ERA가 높을수록, 타자면 팀 OPS가 낮을수록 보강 유인 추가
    const teamStatNeed =
      role === '선발' || role === '불펜'
        ? Math.max(0, (profile.era - 4.2) * 0.35)
        : Math.max(0, (0.775 - profile.ops) * 4.5);

    if (isOrig) {
      // 원소속팀 잔류 유인: 기본 프랜차이즈 가산점 + 선수 WAR 기여도 + 원소속팀 포지션 의존도
      const franchiseBonus = 1.45 + Math.max(0, war) * 0.22;
      const retentionNeed = deficitScore * 0.55;
      return { code, logit: franchiseBonus + retentionNeed };
    }

    // 타 구단 영입 유인: 포지션 결손도 + 팀 보조 지표 + 선수 가치 - FA 등급 보상 장벽
    const playerAppeal = Math.max(-0.2, war * 0.14);
    const contenderBoost = war >= 2.0 && profile.rank <= 5 ? 0.22 : 0;
    const logit = deficitScore + teamStatNeed + playerAppeal + contenderBoost - transferPenalty;
    return { code, logit };
  });

  // 상위 3개 구단을 추려 Softmax 로 3자 간 상대 적합도 확률(%)을 산출한다 (합계 100%)
  const top3Raw = [...rawScores].sort((a, b) => b.logit - a.logit).slice(0, 3);
  const weights = top3Raw.map((item) => Math.exp(item.logit));
  const weightSum = weights.reduce((a, b) => a + b, 0);
  const probs = weights.map((w) => Math.round((w / weightSum) * 100));
  const diff = 100 - (probs[0] + probs[1] + probs[2]);
  probs[0] += diff;

  const buildCandidate = (code: TeamCode, probability: number): FADestinationCandidate => {
    const isRetention = code === player.team;
    const roleWar = TEAM_NEEDS_2026[code].positionWar[role];
    const rank = positionWarRank(code, role);
    const teamShort = TEAM_ASSETS[code].shortName;

    const rationale = isRetention
      ? `원소속팀 ${teamShort} 내 ${role} WAR 합계는 ${roleWar.toFixed(2)}(리그 ${rank}위)이며, 보상 부담 없이 전력을 유지할 수 있는 최우선 선택지입니다.`
      : `${teamShort}의 2026 시즌 ${role} 합산 WAR는 ${roleWar.toFixed(2)}(10개 구단 중 ${rank}위, 리그 평균 ${meanRoleWar.toFixed(2)})로 외부 ${role} 보강 수요가 높습니다.`;

    return {
      team: code,
      isRetention,
      probability,
      roleWar,
      roleWarRank: rank,
      rationale,
    };
  };

  const topCandidates = [
    buildCandidate(top3Raw[0].code, probs[0]),
    buildCandidate(top3Raw[1].code, probs[1]),
    buildCandidate(top3Raw[2].code, probs[2]),
  ] as const;

  const first = topCandidates[0];
  const second = topCandidates[1];

  return {
    team: first.team,
    label: first.isRetention
      ? `${TEAM_ASSETS[first.team].shortName} 잔류 우세 (${first.probability}%)`
      : `${TEAM_ASSETS[first.team].shortName} 이적 유력 (${first.probability}%)`,
    confidence: '낮음',
    topCandidates,
    compensationRule: GRADE_COMPENSATION_RULES[player.grade],
    reasons: [
      `2026 시즌 실적: ${summaryLine}`,
      `1순위 ${TEAM_ASSETS[first.team].name}(${first.probability}%): ${first.rationale}`,
      `2순위 경쟁 후보 ${TEAM_ASSETS[second.team].name}(${second.probability}%): ${second.rationale}`,
      GRADE_COMPENSATION_RULES[player.grade],
    ],
  };
}

const ALL_ROLES: readonly FAPositionRole[] = ['포수', '내야수', '외야수', '선발', '불펜'];

/**
 * "내가 단장이라면" FA 영입·잔류 시뮬레이터.
 *
 * 선택한 구단(targetTeam)과 영입·잔류 체크한 미계약 FA 선수 이름 목록(selectedNames)을 받아:
 *  - 타 구단에서 영입한 선수의 WAR는 해당 포지션에 더하고
 *  - 우리 구단 소속 미계약 FA 중 체크하지 않은(이탈 가정) 선수의 양수 WAR는 해당 포지션에서 차감하여
 * 5대 포지션별 WAR 및 10개 구단 내 순위 변화, 2027 시즌 예상 승수 증감, 발생 보상선수/보상금을 계산한다.
 */
export function simulateFASignings(
  targetTeam: TeamCode,
  selectedNames: readonly string[],
  playersPool: readonly FAPlayer[] = FA_2027,
): FASimulationResult {
  const selectedSet = new Set(selectedNames);
  const pendingPlayers = playersPool.filter((p) => !p.contract);

  const retainedPlayers = pendingPlayers.filter(
    (p) => p.team === targetTeam && selectedSet.has(p.name),
  );
  const lostOwnPlayers = pendingPlayers.filter(
    (p) => p.team === targetTeam && !selectedSet.has(p.name),
  );
  const externalSignings = pendingPlayers.filter(
    (p) => p.team !== targetTeam && selectedSet.has(p.name),
  );

  // KBO FA 외부 영입 상한(승인 선수 수 기준 최대 3명까지가 일반적인 상한선)
  const externalCountLimitExceeded = externalSignings.length > 3;

  const addedExternalWar = Number(
    externalSignings.reduce((sum, p) => sum + p.stats.war, 0).toFixed(2),
  );
  const lostOwnWar = Number(
    lostOwnPlayers.reduce((sum, p) => sum + Math.max(0, p.stats.war), 0).toFixed(2),
  );
  const netWarDelta = Number((addedExternalWar - lostOwnWar).toFixed(2));

  const roleImpacts: FASimulationRoleImpact[] = ALL_ROLES.map((role) => {
    const beforeWar = TEAM_NEEDS_2026[targetTeam].positionWar[role];
    const addedRoleWar = externalSignings
      .filter((p) => p.stats.role === role)
      .reduce((sum, p) => sum + p.stats.war, 0);
    const lostRoleWar = lostOwnPlayers
      .filter((p) => p.stats.role === role)
      .reduce((sum, p) => sum + Math.max(0, p.stats.war), 0);
    const deltaWar = Number((addedRoleWar - lostRoleWar).toFixed(2));
    const afterWar = Number((beforeWar + deltaWar).toFixed(2));

    const beforeRank = positionWarRank(targetTeam, role);
    const simulatedLeagueWars = TEAM_CODES.map((code) => ({
      code,
      war: code === targetTeam ? afterWar : TEAM_NEEDS_2026[code].positionWar[role],
    })).sort((a, b) => b.war - a.war);
    const afterRank = simulatedLeagueWars.findIndex((item) => item.code === targetTeam) + 1;

    return {
      role,
      beforeWar,
      afterWar,
      deltaWar,
      beforeRank,
      afterRank,
    };
  });

  const baseWins = Math.round(TEAM_NEEDS_2026[targetTeam].winRate * 144);
  const projectedWins = Number(Math.max(30, Math.min(115, baseWins + netWarDelta)).toFixed(1));

  const gradeACount = externalSignings.filter((p) => p.grade === 'A').length;
  const gradeBCount = externalSignings.filter((p) => p.grade === 'B').length;
  const gradeCCount = externalSignings.filter((p) => p.grade === 'C').length;

  return {
    team: targetTeam,
    retainedPlayers,
    externalSignings,
    lostOwnPlayers,
    externalCountLimitExceeded,
    addedExternalWar,
    lostOwnWar,
    netWarDelta,
    baseWins,
    projectedWins,
    roleImpacts,
    compensationSummary: {
      gradeACount,
      gradeBCount,
      gradeCCount,
      protected20Count: gradeACount,
      protected25Count: gradeBCount,
      items: externalSignings.map((player) => ({
        player,
        rule: GRADE_COMPENSATION_RULES[player.grade],
      })),
    },
  };
}

