import { getSeasonSnapshot } from '@/lib/snapshots';
import { FA_2027, FA_AS_OF, type FAPlayer } from '@/lib/fa-market';
import { MODEL, winProbability } from '@/lib/prediction';
import { findTeam, TEAM_ASSETS, TEAM_CODES, type TeamCode } from '@/lib/team-assets';

export type OffseasonMoveType =
  | 'FA 이적'
  | 'FA 보상선수'
  | '사인 앤드 트레이드'
  | '트레이드'
  | '옵트아웃 이적'
  | '방출 영입';

export interface OffseasonPlayerMove {
  id: string;
  name: string;
  playerId?: string;
  playerType: 'HITTER' | 'PITCHER';
  role: string;
  fromTeam: TeamCode;
  toTeam: TeamCode;
  moveType: OffseasonMoveType;
  /** 2026 시즌 공식 WAR (1군 기록이 없으면 0) */
  war2026: number;
  note: string;
}

export type ForeignSlotCategory = 'FOREIGN_PITCHER' | 'FOREIGN_HITTER' | 'ASIAN_QUOTA';
export type ForeignSigningStatus = '재계약' | '신규 영입' | '아직 미정';

export interface ForeignPlayerSlot2027 {
  slotLabel: '외국인 타자' | '외국인 투수' | '아시아쿼터 (투수)';
  category: ForeignSlotCategory;
  name: string;
  status: ForeignSigningStatus;
  nationality?: string;
  contractText: string;
  note: string;
  /** Google News 다중 언론사 합의로 실시간 자동 감지된 계약 여부 */
  liveDetected?: boolean;
  confirmedOutlets?: number;
  sourceUrl?: string;
}

export interface Team2027Projection {
  teamCode: TeamCode;
  teamName: string;
  shortName: string;
  rank2026: number;
  projectedRank: number;
  /** 양수면 2026 대비 순위 상승, 음수면 하락 */
  rankDelta: number;
  wins2026: number;
  losses2026: number;
  draws2026: number;
  batterWar2026: number;
  pitcherWar2026: number;
  totalWar2026: number;
  deltaBatterWar: number;
  deltaPitcherWar: number;
  deltaTotalWar: number;
  projectedBatterWar: number;
  projectedPitcherWar: number;
  projectedTotalWar: number;
  talent: number;
  projectedWins: number;
  projectedLosses: number;
  projectedWinRate: number;
  playoffOdds: number;
  pennantOdds: number;
  finalsOdds: number;
  championshipOdds: number;
  inMoves: OffseasonPlayerMove[];
  outMoves: OffseasonPlayerMove[];
  retainedFAs: Array<{ name: string; war2026: number; years: string; maxEok: number }>;
  unsignedOwnFAs: Array<{ name: string; war2026: number; role: string }>;
  foreignRoster: ForeignPlayerSlot2027[];
  foreignSignedCount: number;
}

export interface Season2027PreviewReport {
  asOf: string;
  iterations: number;
  unsignedMode: 'retain' | 'leave';
  totalMovesReflected: number;
  teams: Team2027Projection[];
  summary: {
    favoriteTeam: Team2027Projection;
    biggestWinner: Team2027Projection;
    biggestLoser: Team2027Projection;
    totalForeignConfirmed: number;
    totalForeignSlots: number;
  };
  liveForeignMeta?: {
    lastCheckedAt: string;
    scannedHeadlines: number;
    liveDetectedCount: number;
  };
  generatedAt: string;
}

const round2 = (n: number) => Number(n.toFixed(2));
const round1 = (n: number) => Number(n.toFixed(1));

/**
 * 2026-12-21 기준 확인된 2026~2027 스토브리그 국내 선수 이동 내역
 * (FA 이적, FA 보상선수, 사인 앤드 트레이드, 일반 트레이드, 옵트아웃·방출 영입).
 * war2026 값은 내장 2026 공식 스냅샷(seasons-2008-2026.json)에서 자동 조회한다.
 */
export interface OffseasonMoveSeed {
  id: string;
  name: string;
  playerType: 'HITTER' | 'PITCHER';
  role: string;
  fromTeam: TeamCode;
  toTeam: TeamCode;
  moveType: OffseasonMoveType;
  note: string;
}

export const OFFSEASON_MOVE_SEEDS_2027: readonly OffseasonMoveSeed[] = [
  // FA 이적 4건
  {
    id: 'fa-koo-samsung-ssg',
    name: '구자욱',
    playerType: 'HITTER',
    role: '외야수',
    fromTeam: 'SAMSUNG',
    toTeam: 'SSG',
    moveType: 'FA 이적',
    note: '8년 총액 308억 (KBO 역대 최고 총액)',
  },
  {
    id: 'fa-hong-lg-kia',
    name: '홍창기',
    playerType: 'HITTER',
    role: '외야수',
    fromTeam: 'LG',
    toTeam: 'KIA',
    moveType: 'FA 이적',
    note: '4년 총액 100억 이적',
  },
  {
    id: 'fa-kimhr-kia-kiwoom',
    name: '김호령',
    playerType: 'HITTER',
    role: '외야수',
    fromTeam: 'KIA',
    toTeam: 'KIWOOM',
    moveType: 'FA 이적',
    note: '4년 총액 55억 이적 (C등급)',
  },
  {
    id: 'fa-parkdw-lg-doosan',
    name: '박동원',
    playerType: 'HITTER',
    role: '포수',
    fromTeam: 'LG',
    toTeam: 'DOOSAN',
    moveType: 'FA 이적',
    note: '4년 총액 50억 이적',
  },

  // FA 보상선수 2건
  {
    id: 'comp-parksh-ssg-samsung',
    name: '박시후',
    playerType: 'PITCHER',
    role: '투수',
    fromTeam: 'SSG',
    toTeam: 'SAMSUNG',
    moveType: 'FA 보상선수',
    note: '구자욱 FA 이적 보상선수 (보상금 10억 별도)',
  },
  {
    id: 'comp-parkmin-kia-lg',
    name: '박민',
    playerType: 'HITTER',
    role: '내야수',
    fromTeam: 'KIA',
    toTeam: 'LG',
    moveType: 'FA 보상선수',
    note: '홍창기 FA 이적 보상선수 (보상금 10.4억 별도)',
  },

  // 사인 앤드 트레이드 (KT 배정대 ↔ 두산 김기연·천현재)
  {
    id: 'snt-baejd-kt-doosan',
    name: '배정대',
    playerType: 'HITTER',
    role: '외야수',
    fromTeam: 'KT',
    toTeam: 'DOOSAN',
    moveType: '사인 앤드 트레이드',
    note: '3년 최대 14억 계약 후 두산 이적',
  },
  {
    id: 'snt-kimgy-doosan-kt',
    name: '김기연',
    playerType: 'HITTER',
    role: '포수',
    fromTeam: 'DOOSAN',
    toTeam: 'KT',
    moveType: '트레이드',
    note: '배정대 사인 앤드 트레이드 반대급부',
  },
  {
    id: 'snt-cheonhj-doosan-kt',
    name: '천현재',
    playerType: 'HITTER',
    role: '외야수',
    fromTeam: 'DOOSAN',
    toTeam: 'KT',
    moveType: '트레이드',
    note: '배정대 사인 앤드 트레이드 반대급부 (2026 1군 기록 없음)',
  },

  // 1:1 트레이드 (롯데 정철원 ↔ 키움 임지열)
  {
    id: 'trade-jeongcw-lotte-kiwoom',
    name: '정철원',
    playerType: 'PITCHER',
    role: '불펜',
    fromTeam: 'LOTTE',
    toTeam: 'KIWOOM',
    moveType: '트레이드',
    note: '11월 20일 임지열과 1:1 트레이드',
  },
  {
    id: 'trade-limjy-kiwoom-lotte',
    name: '임지열',
    playerType: 'HITTER',
    role: '외야수',
    fromTeam: 'KIWOOM',
    toTeam: 'LOTTE',
    moveType: '트레이드',
    note: '11월 20일 정철원과 1:1 트레이드',
  },

  // 옵트아웃·방출 영입 4건
  {
    id: 'optout-hamdj-lg-kiwoom',
    name: '함덕주',
    playerType: 'PITCHER',
    role: '불펜',
    fromTeam: 'LG',
    toTeam: 'KIWOOM',
    moveType: '옵트아웃 이적',
    note: '옵트아웃 후 2년 최대 12억 이적',
  },
  {
    id: 'rel-kimms-ssg-lg',
    name: '김민식',
    playerType: 'HITTER',
    role: '포수',
    fromTeam: 'SSG',
    toTeam: 'LG',
    moveType: '방출 영입',
    note: 'SSG 방출 후 LG 영입',
  },
  {
    id: 'rel-kimms-doosan-ssg',
    name: '김명신',
    playerType: 'PITCHER',
    role: '불펜',
    fromTeam: 'DOOSAN',
    toTeam: 'SSG',
    moveType: '방출 영입',
    note: '두산 방출 후 SSG 영입',
  },
  {
    id: 'rel-kojw-kia-kiwoom',
    name: '고종욱',
    playerType: 'HITTER',
    role: '외야수',
    fromTeam: 'KIA',
    toTeam: 'KIWOOM',
    moveType: '방출 영입',
    note: 'KIA 방출 후 1년 1억 키움 복귀',
  },
];

/**
 * 2026-12-21 기준 2027 시즌 KBO 10개 구단 외국인 선수(3명) + 아시아쿼터(1명) 계약 현황.
 * 2027 시즌 아시아쿼터는 10개 구단 모두 투수를 선택해 전원 확정되었다.
 */
export const FOREIGN_ROSTERS_2027: Record<TeamCode, ForeignPlayerSlot2027[]> = {
  KIA: [
    {
      slotLabel: '외국인 타자',
      category: 'FOREIGN_HITTER',
      name: '해럴드 카스트로',
      status: '재계약',
      nationality: '베네수엘라',
      contractText: '최대 130만 달러',
      note: '중심타선 핵심 자원 잔류',
    },
    {
      slotLabel: '외국인 투수',
      category: 'FOREIGN_PITCHER',
      name: '제임스 네일',
      status: '재계약',
      nationality: '미국',
      contractText: '최대 180만 달러',
      note: '1선발 에이스 잔류 · 외인 3+1 전원 재계약',
    },
    {
      slotLabel: '외국인 투수',
      category: 'FOREIGN_PITCHER',
      name: '애덤 올러',
      status: '재계약',
      nationality: '미국',
      contractText: '최대 150만 달러',
      note: '원투펀치 동행 확정',
    },
    {
      slotLabel: '아시아쿼터 (투수)',
      category: 'ASIAN_QUOTA',
      name: '시라카와 케이쇼',
      status: '재계약',
      nationality: '일본',
      contractText: '재계약 확정',
      note: '대체 합류 활약 인정받아 재계약',
    },
  ],
  LG: [
    {
      slotLabel: '외국인 타자',
      category: 'FOREIGN_HITTER',
      name: '오스틴 딘',
      status: '재계약',
      nationality: '미국',
      contractText: '총액 200만 달러',
      note: '2026 타자 WAR 1위(8.72 · 41홈런) · 외인 타자 최고 대우 잔류',
    },
    {
      slotLabel: '외국인 투수',
      category: 'FOREIGN_PITCHER',
      name: '앤더스 톨허스트',
      status: '재계약',
      nationality: '미국',
      contractText: '총액 120만 달러',
      note: '선발진 핵심 잔류 확정',
    },
    {
      slotLabel: '외국인 투수',
      category: 'FOREIGN_PITCHER',
      name: '트리스탄 백',
      status: '신규 영입',
      nationality: '미국',
      contractText: '신규 계약 확정',
      note: 'MLB(샌프란시스코) 출신 우완 선발 보강',
    },
    {
      slotLabel: '아시아쿼터 (투수)',
      category: 'ASIAN_QUOTA',
      name: '존 케네디',
      status: '재계약',
      nationality: '호주',
      contractText: '재계약 확정',
      note: '안정적 마운드 운영으로 재계약 완료',
    },
  ],
  SAMSUNG: [
    {
      slotLabel: '외국인 타자',
      category: 'FOREIGN_HITTER',
      name: '르윈 디아즈',
      status: '재계약',
      nationality: '도미니카',
      contractText: '보장 140만 달러',
      note: '4시즌 연속 동행 · 중심 거포 유지',
    },
    {
      slotLabel: '외국인 투수',
      category: 'FOREIGN_PITCHER',
      name: '아리엘 후라도',
      status: '재계약',
      nationality: '파나마',
      contractText: '최대 170만 달러',
      note: '보장 160만 · 인센티브 10만 · 우승 주역 3년 차 동행',
    },
    {
      slotLabel: '외국인 투수',
      category: 'FOREIGN_PITCHER',
      name: '브라이언 마타',
      status: '신규 영입',
      nationality: '베네수엘라',
      contractText: '최대 90만 달러',
      note: 'NPB 요미우리 출신 우완 파이어볼러 (페덱 이탈 대체)',
    },
    {
      slotLabel: '아시아쿼터 (투수)',
      category: 'ASIAN_QUOTA',
      name: '잭 오러클린',
      status: '신규 영입',
      nationality: '호주',
      contractText: '총액 20만 달러',
      note: '좌완 투수 · 2026 대체 외인 경험 보유',
    },
  ],
  SSG: [
    {
      slotLabel: '외국인 타자',
      category: 'FOREIGN_HITTER',
      name: '리스 하인즈',
      status: '신규 영입',
      nationality: '미국',
      contractText: '총액 87.8만 달러',
      note: '에레디아와 결별 후 20대 거포 외야수로 세대교체',
    },
    {
      slotLabel: '외국인 투수',
      category: 'FOREIGN_PITCHER',
      name: '페드로 아빌라',
      status: '재계약',
      nationality: '베네수엘라',
      contractText: '2년 최대 310만 달러',
      note: 'KBO 외국인 투수 최초 다년 계약 재계약',
    },
    {
      slotLabel: '외국인 투수',
      category: 'FOREIGN_PITCHER',
      name: '라이언 리차드슨',
      status: '신규 영입',
      nationality: '미국',
      contractText: '총액 100만 달러',
      note: '신규 외국인 선발 영입 완료',
    },
    {
      slotLabel: '아시아쿼터 (투수)',
      category: 'ASIAN_QUOTA',
      name: '이와시타 다이키',
      status: '신규 영입',
      nationality: '일본',
      contractText: '총액 15만 달러',
      note: 'NPB 경험 풍부한 베테랑 투수 영입',
    },
  ],
  LOTTE: [
    {
      slotLabel: '외국인 타자',
      category: 'FOREIGN_HITTER',
      name: '빅터 레이예스',
      status: '재계약',
      nationality: '베네수엘라',
      contractText: '총액 180만 달러',
      note: '핵심 안타 머신 잔류 · 외인 3+1 전원 재계약',
    },
    {
      slotLabel: '외국인 투수',
      category: 'FOREIGN_PITCHER',
      name: '엘빈 로드리게스',
      status: '재계약',
      nationality: '도미니카',
      contractText: '총액 130만 달러',
      note: '원투펀치 재계약 완료',
    },
    {
      slotLabel: '외국인 투수',
      category: 'FOREIGN_PITCHER',
      name: '제레미 비슬리',
      status: '재계약',
      nationality: '미국',
      contractText: '총액 110만 달러',
      note: '기존 선발 로테이션 연속성 유지',
    },
    {
      slotLabel: '아시아쿼터 (투수)',
      category: 'ASIAN_QUOTA',
      name: '이이무라 쇼타',
      status: '재계약',
      nationality: '일본',
      contractText: '총액 20만 달러',
      note: '2026 대체 합류 호평으로 재계약 완료',
    },
  ],
  KIWOOM: [
    {
      slotLabel: '외국인 타자',
      category: 'FOREIGN_HITTER',
      name: '맷 데이비슨',
      status: '재계약',
      nationality: '미국',
      contractText: '총액 110만 달러',
      note: '중심 거포 1루수 잔류 (외인 타자 2명 체제)',
    },
    {
      slotLabel: '외국인 타자',
      category: 'FOREIGN_HITTER',
      name: '케스턴 히우라',
      status: '재계약',
      nationality: '미국',
      contractText: '총액 80만 달러',
      note: '외국인 타자 2인 체제 핵심 조각 잔류',
    },
    {
      slotLabel: '외국인 투수',
      category: 'FOREIGN_PITCHER',
      name: '라울 알칸타라',
      status: '재계약',
      nationality: '도미니카',
      contractText: '총액 110만 달러',
      note: '3년 연속 에이스 동행 확정',
    },
    {
      slotLabel: '아시아쿼터 (투수)',
      category: 'ASIAN_QUOTA',
      name: '후쿠타니 코지',
      status: '신규 영입',
      nationality: '일본',
      contractText: '연봉 20만 달러',
      note: 'NPB 주니치 출신 베테랑 우완 보강',
    },
  ],
  KT: [
    {
      slotLabel: '외국인 타자',
      category: 'FOREIGN_HITTER',
      name: '샘 힐리어드',
      status: '재계약',
      nationality: '미국',
      contractText: '총액 150만 달러',
      note: '2026 타점왕(139타점) · 44홈런 · WAR 6.60 재계약',
    },
    {
      slotLabel: '외국인 투수',
      category: 'FOREIGN_PITCHER',
      name: '데이비스 대니엘',
      status: '재계약',
      nationality: '미국',
      contractText: '총액 120만 달러',
      note: '2026 후반기 10G ERA 2.13 에이스 잔류',
    },
    {
      slotLabel: '외국인 투수',
      category: 'FOREIGN_PITCHER',
      name: '마이클 로렌젠',
      status: '신규 영입',
      nationality: '미국',
      contractText: '총액 100만 달러',
      note: '계약금 20만 · 연봉 80만 · MLB 올스타·노히트노런 출신 우완 (12/22 확정)',
    },
    {
      slotLabel: '아시아쿼터 (투수)',
      category: 'ASIAN_QUOTA',
      name: '루이스 소프',
      status: '신규 영입',
      nationality: '호주',
      contractText: '총액 20만 달러',
      note: '호주 국대·MLB 미네소타 출신 좌완 투수 영입',
    },
  ],
  HANWHA: [
    {
      slotLabel: '외국인 타자',
      category: 'FOREIGN_HITTER',
      name: '스튜어트 페어차일드',
      status: '신규 영입',
      nationality: '미국(대만계)',
      contractText: '총액 80만 달러',
      note: '계약금 10만 · 연봉 40만 · 옵션 30만 · 2026 WBC 대만 국대 중견수 영입 확정',
    },
    {
      slotLabel: '외국인 투수',
      category: 'FOREIGN_PITCHER',
      name: '트로이 왓슨',
      status: '신규 영입',
      nationality: '미국',
      contractText: '총액 100만 달러',
      note: '최고 157km 우완 파이어볼러 영입',
    },
    {
      slotLabel: '외국인 투수',
      category: 'FOREIGN_PITCHER',
      name: '제시 숄턴스',
      status: '신규 영입',
      nationality: '미국',
      contractText: '신규 계약 확정',
      note: '선발 원투펀치 전면 개편 완료',
    },
    {
      slotLabel: '아시아쿼터 (투수)',
      category: 'ASIAN_QUOTA',
      name: '왕옌청',
      status: '재계약',
      nationality: '대만',
      contractText: '총액 30만 달러',
      note: '2026 팀 최다 11승 · 아시아쿼터 최고액 재계약',
    },
  ],
  NC: [
    {
      slotLabel: '외국인 타자',
      category: 'FOREIGN_HITTER',
      name: '에드워드 줄리엔',
      status: '신규 영입',
      nationality: '캐나다',
      contractText: '총액 100만 달러',
      note: 'MLB 통산 30홈런 좌타 내야수 (1루수 기용 예정)',
    },
    {
      slotLabel: '외국인 투수',
      category: 'FOREIGN_PITCHER',
      name: '제이슨 알렉산더',
      status: '신규 영입',
      nationality: '미국',
      contractText: '총액 90만 달러',
      note: 'MLB 7승 우완 선발 (라일리 톰슨 MLB 진출 대체)',
    },
    {
      slotLabel: '외국인 투수',
      category: 'FOREIGN_PITCHER',
      name: '아직 미정',
      status: '아직 미정',
      contractText: '계약 미정',
      note: '잔여 외국인 선발 1자리 영입 협상 진행 중',
    },
    {
      slotLabel: '아시아쿼터 (투수)',
      category: 'ASIAN_QUOTA',
      name: '토다 나츠키',
      status: '재계약',
      nationality: '일본',
      contractText: '총액 21만 달러',
      note: '2026 풀타임 소화 활약으로 재계약 확정',
    },
  ],
  DOOSAN: [
    {
      slotLabel: '외국인 타자',
      category: 'FOREIGN_HITTER',
      name: '아직 미정',
      status: '아직 미정',
      contractText: '계약 미정',
      note: '우타 거포 1루수 타일러 록클리어 영입 최종 조율 중',
    },
    {
      slotLabel: '외국인 투수',
      category: 'FOREIGN_PITCHER',
      name: '호세 수아레즈',
      status: '신규 영입',
      nationality: '베네수엘라',
      contractText: '총액 100만 달러',
      note: 'MLB 풀타임 선발 경력 좌완 영입 (계약금 12.5만 · 연봉 87.5만)',
    },
    {
      slotLabel: '외국인 투수',
      category: 'FOREIGN_PITCHER',
      name: '아직 미정',
      status: '아직 미정',
      contractText: '계약 미정',
      note: 'MLB 우완 스펜서 비벤스 영입 최종 절차 조율 중',
    },
    {
      slotLabel: '아시아쿼터 (투수)',
      category: 'ASIAN_QUOTA',
      name: '타카다 타쿠로',
      status: '재계약',
      nationality: '일본',
      contractText: '총액 22만 달러',
      note: '2026 연착륙 성공 · 좌완 투수 조기 재계약',
    },
  ],
};

function makeRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function simulateSeries(
  high: number,
  low: number,
  winsNeeded: number,
  homePattern: boolean[],
  rand: () => number,
): boolean {
  let hi = 0;
  let lo = 0;
  for (const highHome of homePattern) {
    if (hi === winsNeeded || lo === winsNeeded) break;
    if (rand() < winProbability(high, low, highHome)) hi += 1;
    else lo += 1;
  }
  return hi >= winsNeeded;
}

function simulatePostseason(
  seedTalent: number[],
  rand: () => number,
): { champion: number; finalists: [number, number] } {
  const wildcard =
    rand() < winProbability(seedTalent[4], seedTalent[3], false) &&
    rand() < winProbability(seedTalent[4], seedTalent[3], false)
      ? 4
      : 3;

  const semiFinal = simulateSeries(
    seedTalent[2],
    seedTalent[wildcard],
    3,
    [true, true, false, false, true],
    rand,
  )
    ? 2
    : wildcard;

  const playoff = simulateSeries(
    seedTalent[1],
    seedTalent[semiFinal],
    3,
    [true, true, false, false, true],
    rand,
  )
    ? 1
    : semiFinal;

  const champion = simulateSeries(
    seedTalent[0],
    seedTalent[playoff],
    4,
    [true, true, false, false, false, true, true],
    rand,
  )
    ? 0
    : playoff;

  return { champion, finalists: [0, playoff] };
}

/** 2026 스냅샷에서 특정 선수의 2026 시즌 공식 WAR과 playerId를 조회한다. */
function lookupPlayer2026War(
  name: string,
  fromTeam: TeamCode,
  playerType: 'HITTER' | 'PITCHER',
): { war: number; playerId?: string } {
  const snap = getSeasonSnapshot(2026);
  if (!snap) return { war: 0 };

  if (playerType === 'HITTER') {
    const exact = snap.hitters.find(
      (h) => h.name === name && findTeam(h.team)?.code === fromTeam,
    );
    if (exact) return { war: round2(exact.war), playerId: exact.playerId };
    const fallback = snap.hitters.find((h) => h.name === name);
    return fallback ? { war: round2(fallback.war), playerId: fallback.playerId } : { war: 0 };
  }

  const exact = snap.pitchers.find(
    (p) => p.name === name && findTeam(p.team)?.code === fromTeam,
  );
  if (exact) return { war: round2(exact.war), playerId: exact.playerId };
  const fallback = snap.pitchers.find((p) => p.name === name);
  return fallback ? { war: round2(fallback.war), playerId: fallback.playerId } : { war: 0 };
}

/**
 * 2026 공식 팀 WAR + 2026~2027 스토브리그 FA/트레이드/보상선수/방출영입 IN·OUT을 합산해
 * 2027 KBO 시즌 예상 순위와 20,000회 몬테카를로 우승 확률, 구단별 외국인(3+1) 현황을 계산한다.
 */
export function buildSeason2027Preview(options?: {
  livePlayers?: readonly FAPlayer[];
  foreignRosters?: Record<TeamCode, ForeignPlayerSlot2027[]>;
  liveForeignMeta?: Season2027PreviewReport['liveForeignMeta'];
  unsignedMode?: 'retain' | 'leave';
  iterations?: number;
  asOf?: string;
}): Season2027PreviewReport {
  const unsignedMode = options?.unsignedMode ?? 'retain';
  const iterations = Math.min(50000, Math.max(2000, options?.iterations ?? 20000));
  const faPlayers = options?.livePlayers ?? FA_2027;
  const rostersByTeam = options?.foreignRosters ?? FOREIGN_ROSTERS_2027;
  const asOf = options?.asOf ?? '2026-12-23';

  const snap2026 = getSeasonSnapshot(2026);
  if (!snap2026) {
    throw new Error('2026 season snapshot is unavailable');
  }

  // 1) 정적 스토브리그 이동 + 실시간 감지된 신규 FA 이적 자동 병합
  const resolvedMoves: OffseasonPlayerMove[] = OFFSEASON_MOVE_SEEDS_2027.map((seed) => {
    const found = lookupPlayer2026War(seed.name, seed.fromTeam, seed.playerType);
    return {
      ...seed,
      playerId: found.playerId,
      war2026: found.war,
    };
  });

  const existingMoveNames = new Set(resolvedMoves.map((m) => m.name));
  for (const fa of faPlayers) {
    if (!fa.contract) continue;
    if (fa.contract.team === fa.team) continue; // 잔류는 WAR 순변동 0
    if (existingMoveNames.has(fa.name)) continue;

    const playerType: 'HITTER' | 'PITCHER' =
      fa.stats.role === '선발' || fa.stats.role === '불펜' ? 'PITCHER' : 'HITTER';
    resolvedMoves.push({
      id: `live-fa-${fa.name}-${fa.team}-${fa.contract.team}`,
      name: fa.name,
      playerId: fa.stats.playerId,
      playerType,
      role: fa.stats.role,
      fromTeam: fa.team,
      toTeam: fa.contract.team,
      moveType: 'FA 이적',
      war2026: round2(fa.stats.war),
      note: `${fa.contract.years} 최대 ${fa.contract.maxEok}억 실시간 감지 이적`,
    });
    existingMoveNames.add(fa.name);
  }

  // 2) 10개 구단별 2026 기본 WAR 및 2027 예상 WAR 집계
  const teamBase = TEAM_CODES.map((code) => {
    const teamRow = snap2026.teams.find(
      (t) => findTeam(t.teamCode, t.shortName, t.teamName)?.code === code,
    );
    const batterWar2026 = round2(
      snap2026.hitters
        .filter((h) => findTeam(h.team)?.code === code)
        .reduce((acc, h) => acc + h.war, 0),
    );
    const pitcherWar2026 = round2(
      snap2026.pitchers
        .filter((p) => findTeam(p.team)?.code === code)
        .reduce((acc, p) => acc + p.war, 0),
    );
    const totalWar2026 = round2(batterWar2026 + pitcherWar2026);

    const inMoves = resolvedMoves.filter((m) => m.toTeam === code);
    const outMoves = resolvedMoves.filter((m) => m.fromTeam === code);

    const retainedFAs = faPlayers
      .filter((p) => p.team === code && p.contract?.team === code)
      .map((p) => ({
        name: p.name,
        war2026: round2(p.stats.war),
        years: p.contract!.years,
        maxEok: p.contract!.maxEok,
      }));

    const unsignedOwnFAs = faPlayers
      .filter((p) => p.team === code && !p.contract)
      .map((p) => ({
        name: p.name,
        war2026: round2(p.stats.war),
        role: p.stats.role,
      }));

    let deltaBatterWar =
      inMoves.filter((m) => m.playerType === 'HITTER').reduce((a, m) => a + m.war2026, 0) -
      outMoves.filter((m) => m.playerType === 'HITTER').reduce((a, m) => a + m.war2026, 0);
    let deltaPitcherWar =
      inMoves.filter((m) => m.playerType === 'PITCHER').reduce((a, m) => a + m.war2026, 0) -
      outMoves.filter((m) => m.playerType === 'PITCHER').reduce((a, m) => a + m.war2026, 0);

    // unsignedMode === 'leave' 이면 아직 미계약인 내부 FA의 2026 WAR도 이탈 처리
    if (unsignedMode === 'leave') {
      for (const u of unsignedOwnFAs) {
        if (u.role === '선발' || u.role === '불펜') deltaPitcherWar -= u.war2026;
        else deltaBatterWar -= u.war2026;
      }
    }

    deltaBatterWar = round2(deltaBatterWar);
    deltaPitcherWar = round2(deltaPitcherWar);
    const deltaTotalWar = round2(deltaBatterWar + deltaPitcherWar);
    const projectedBatterWar = round2(batterWar2026 + deltaBatterWar);
    const projectedPitcherWar = round2(pitcherWar2026 + deltaPitcherWar);
    const projectedTotalWar = round2(totalWar2026 + deltaTotalWar);

    return {
      code,
      teamName: TEAM_ASSETS[code].name,
      shortName: TEAM_ASSETS[code].shortName,
      rank2026: teamRow?.rank ?? 10,
      wins2026: teamRow?.wins ?? 0,
      losses2026: teamRow?.losses ?? 0,
      draws2026: teamRow?.draws ?? 0,
      batterWar2026,
      pitcherWar2026,
      totalWar2026,
      deltaBatterWar,
      deltaPitcherWar,
      deltaTotalWar,
      projectedBatterWar,
      projectedPitcherWar,
      projectedTotalWar,
      inMoves,
      outMoves,
      retainedFAs,
      unsignedOwnFAs,
    };
  });

  // 3) 2027 팀 전력 지수(Talent): 리그 평균 WAR 중심화 + 20% 평균 회귀(오프시즌 불확실성 반영)
  const leagueMeanWar =
    teamBase.reduce((acc, t) => acc + t.projectedTotalWar, 0) / (teamBase.length || 1);

  const talents = teamBase.map((t) => {
    const rawRate = 0.5 + (t.projectedTotalWar - leagueMeanWar) / MODEL.seasonGames;
    // 비시즌 변동성(외인 교체·부상·신인)을 고려해 리그 평균 쪽으로 20% 회귀
    const regressed = 0.5 + (rawRate - 0.5) * (1 - MODEL.regression);
    return Math.min(0.76, Math.max(0.24, regressed));
  });

  // 4) 2027 정규시즌 144경기 (팀당 9개 상대 × 16경기: 홈 8 · 원정 8) + 5팀 포스트시즌 20,000회 시뮬레이션
  const n = teamBase.length;
  const schedule: Array<[number, number]> = [];
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      // KBO 정규시즌 상대팀별 16경기 (홈 8경기, 원정 8경기)
      for (let g = 0; g < 8; g += 1) {
        schedule.push([i, j]); // j 홈
        schedule.push([j, i]); // i 홈
      }
    }
  }

  // 빠른 정규시즌 시뮬레이션용 쌍별 승률 사전 계산
  const pairProbAwayWins = Array.from({ length: n }, (_, a) =>
    Array.from({ length: n }, (_, h) => (a === h ? 0.5 : winProbability(talents[a], talents[h], false))),
  );

  const rand = makeRandom(2027 * 7919 + (unsignedMode === 'leave' ? 97 : 13));
  const winSum = new Array(n).fill(0);
  const pennant = new Array(n).fill(0);
  const playoff = new Array(n).fill(0);
  const finals = new Array(n).fill(0);
  const champ = new Array(n).fill(0);

  for (let it = 0; it < iterations; it += 1) {
    const wins = new Array(n).fill(0);
    for (let s = 0; s < schedule.length; s += 1) {
      const [away, home] = schedule[s];
      if (rand() < pairProbAwayWins[away][home]) wins[away] += 1;
      else wins[home] += 1;
    }

    const order = Array.from({ length: n }, (_, i) => i).sort(
      (a, b) => wins[b] - wins[a] || talents[b] - talents[a] || rand() - 0.5,
    );

    for (let i = 0; i < n; i += 1) winSum[order[i]] += wins[order[i]];
    pennant[order[0]] += 1;
    for (let i = 0; i < 5; i += 1) playoff[order[i]] += 1;

    const seeds = order.slice(0, 5);
    const seedTalent = seeds.map((idx) => talents[idx]);
    const { champion, finalists } = simulatePostseason(seedTalent, rand);
    champ[seeds[champion]] += 1;
    for (const f of finalists) finals[seeds[f]] += 1;
  }

  // 5) 결과 조합 및 예상 승수·우승 확률 순위 정렬
  const projections: Team2027Projection[] = teamBase.map((t, i) => {
    const projectedWins = round1(winSum[i] / iterations);
    const projectedLosses = round1(MODEL.seasonGames - projectedWins);
    const projectedWinRate = Number((projectedWins / MODEL.seasonGames).toFixed(3));
    const foreignRoster = rostersByTeam[t.code];
    const foreignSignedCount = foreignRoster.filter((f) => f.status !== '아직 미정').length;

    return {
      teamCode: t.code,
      teamName: t.teamName,
      shortName: t.shortName,
      rank2026: t.rank2026,
      projectedRank: 0,
      rankDelta: 0,
      wins2026: t.wins2026,
      losses2026: t.losses2026,
      draws2026: t.draws2026,
      batterWar2026: t.batterWar2026,
      pitcherWar2026: t.pitcherWar2026,
      totalWar2026: t.totalWar2026,
      deltaBatterWar: t.deltaBatterWar,
      deltaPitcherWar: t.deltaPitcherWar,
      deltaTotalWar: t.deltaTotalWar,
      projectedBatterWar: t.projectedBatterWar,
      projectedPitcherWar: t.projectedPitcherWar,
      projectedTotalWar: t.projectedTotalWar,
      talent: Number(talents[i].toFixed(4)),
      projectedWins,
      projectedLosses,
      projectedWinRate,
      playoffOdds: round1((playoff[i] / iterations) * 100),
      pennantOdds: round1((pennant[i] / iterations) * 100),
      finalsOdds: round1((finals[i] / iterations) * 100),
      championshipOdds: round1((champ[i] / iterations) * 100),
      inMoves: t.inMoves,
      outMoves: t.outMoves,
      retainedFAs: t.retainedFAs,
      unsignedOwnFAs: t.unsignedOwnFAs,
      foreignRoster,
      foreignSignedCount,
    };
  });

  projections.sort(
    (a, b) =>
      b.projectedWins - a.projectedWins ||
      b.championshipOdds - a.championshipOdds ||
      b.projectedTotalWar - a.projectedTotalWar,
  );
  projections.forEach((team, idx) => {
    team.projectedRank = idx + 1;
    team.rankDelta = team.rank2026 - team.projectedRank;
  });

  const favoriteTeam = [...projections].sort((a, b) => b.championshipOdds - a.championshipOdds)[0];
  const biggestWinner = [...projections].sort((a, b) => b.deltaTotalWar - a.deltaTotalWar)[0];
  const biggestLoser = [...projections].sort((a, b) => a.deltaTotalWar - b.deltaTotalWar)[0];
  const totalForeignConfirmed = projections.reduce((acc, t) => acc + t.foreignSignedCount, 0);
  const totalForeignSlots = projections.reduce((acc, t) => acc + t.foreignRoster.length, 0);

  return {
    asOf,
    iterations,
    unsignedMode,
    totalMovesReflected: resolvedMoves.length,
    teams: projections,
    summary: {
      favoriteTeam,
      biggestWinner,
      biggestLoser,
      totalForeignConfirmed,
      totalForeignSlots,
    },
    liveForeignMeta: options?.liveForeignMeta,
    generatedAt: new Date().toISOString(),
  };
}
