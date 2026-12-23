import { getSeasonSnapshot, SNAPSHOT_MAX_YEAR } from '@/lib/snapshots';
import { TEAM_ASSETS, type TeamCode } from '@/lib/team-assets';
import { ADVANCED_FROM } from '@/types/player-career';

export type MegaContractType = 'FA' | 'NON_FA';
export type MegaContractMoveType = '잔류' | '이적' | '해외복귀';
export type MegaContractStatus = 'UPCOMING' | 'ACTIVE' | 'COMPLETED';
export type ContractValueGrade = '초혜자' | '만족' | '보통' | '아쉬움';

export interface HistoricalMegaContractSeed {
  id: string;
  playerId: string;
  name: string;
  playerType: 'HITTER' | 'PITCHER';
  position: string;
  contractType: MegaContractType;
  moveType: MegaContractMoveType;
  fromTeam: TeamCode;
  toTeam: TeamCode;
  /** 계약 발표 연월 (YYYY-MM) */
  signedDate: string;
  /** 계약 적용 시작 시즌 */
  startYear: number;
  /** 계약 적용 종료 시즌 (옵션 포함 최대 기간 기준) */
  endYear: number;
  totalYears: number;
  yearsLabel: string;
  /** 옵션 포함 최대 총액 (억 원) */
  totalEok: number;
  isRecordAtSigning?: boolean;
  highlight: string;
}

export interface HistoricalMegaContractItem extends HistoricalMegaContractSeed {
  aavEok: number;
  status: MegaContractStatus;
  elapsedSeasons: number;
  warSeasons: number;
  performanceSummary: string | null;
  totalWar: number | null;
  proRatedCostEok: number | null;
  costPerWarEok: number | null;
  valueGrade: ContractValueGrade | null;
}

export interface InflationMilestone {
  year: number;
  signedDate: string;
  playerName: string;
  playerId: string;
  teamCode: TeamCode;
  totalEok: number;
  yearsLabel: string;
  contractType: MegaContractType;
  note: string;
}

export interface CumulativeMoneyLeader {
  rank: number;
  playerId: string;
  name: string;
  latestTeam: TeamCode;
  totalEok: number;
  breakdown: string;
}

export interface HistoricalFAArchive {
  fromYear: number;
  toYear: number;
  contracts: HistoricalMegaContractItem[];
  inflationTimeline: InflationMilestone[];
  cumulativeLeaders: CumulativeMoneyLeader[];
  summary: {
    totalContracts: number;
    club100Count: number;
    highestTotal: HistoricalMegaContractItem;
    highestAav: HistoricalMegaContractItem;
    bestValue: HistoricalMegaContractItem | null;
  };
}

/**
 * 2008~2026 KBO 공식 발표 기준 역대 대형 FA · 비FA 다년계약 아카이브 (100억 클럽 + 시대별 최고액 경신 계약 32건).
 * 2008~2010년은 KBO 규정상 타 구단 다년계약·계약금이 금지되었던 시기로, 2011년 재허용 이후 대형 계약이 본격화되었다.
 */
export const HISTORICAL_MEGA_CONTRACTS: readonly HistoricalMegaContractSeed[] = [
  // 2026
  {
    id: 'kimjw-2026-nc',
    playerId: '51907',
    name: '김주원',
    playerType: 'HITTER',
    position: '유격수',
    contractType: 'NON_FA',
    moveType: '잔류',
    fromTeam: 'NC',
    toTeam: 'NC',
    signedDate: '2026-12',
    startYear: 2027,
    endYear: 2036,
    totalYears: 10,
    yearsLabel: '10년',
    totalEok: 310,
    isRecordAtSigning: true,
    highlight:
      'KBO 역대 단일 계약 최고액(310억) 신기록 (연봉 252억·옵션 58억 · 2027–2028 종료 후 MLB 포스팅 도전 보장)',
  },
  {
    id: 'koo-2026-ssg',
    playerId: '62404',
    name: '구자욱',
    playerType: 'HITTER',
    position: '외야수',
    contractType: 'FA',
    moveType: '이적',
    fromTeam: 'SAMSUNG',
    toTeam: 'SSG',
    signedDate: '2026-12',
    startYear: 2027,
    endYear: 2034,
    totalYears: 8,
    yearsLabel: '8년',
    totalEok: 308,
    isRecordAtSigning: true,
    highlight: 'FA 역대 최고 총액(308억) 기록 (계약금 150억·연봉 129억·옵션 29억)',
  },
  {
    id: 'wonti-2026-samsung',
    playerId: '69446',
    name: '원태인',
    playerType: 'PITCHER',
    position: '선발',
    contractType: 'FA',
    moveType: '잔류',
    fromTeam: 'SAMSUNG',
    toTeam: 'SAMSUNG',
    signedDate: '2026-12',
    startYear: 2027,
    endYear: 2030,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 195,
    highlight: '삼성 프랜차이즈 에이스 잔류 · KBO 역대 최고 연평균(48.75억) 신기록',
  },
  {
    id: 'hongck-2026-kia',
    playerId: '66108',
    name: '홍창기',
    playerType: 'HITTER',
    position: '외야수',
    contractType: 'FA',
    moveType: '이적',
    fromTeam: 'LG',
    toTeam: 'KIA',
    signedDate: '2026-12',
    startYear: 2027,
    endYear: 2030,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 100,
    highlight: 'LG 출루 머신 4년 100억 KIA 전격 이적 (보상: 10.4억 + 내야수 박민)',
  },
  {
    id: 'noh-2026-hanwha',
    playerId: '69737',
    name: '노시환',
    playerType: 'HITTER',
    position: '3루수',
    contractType: 'NON_FA',
    moveType: '잔류',
    fromTeam: 'HANWHA',
    toTeam: 'HANWHA',
    signedDate: '2026-02',
    startYear: 2027,
    endYear: 2037,
    totalYears: 11,
    yearsLabel: '11년',
    totalEok: 307,
    isRecordAtSigning: true,
    highlight: 'KBO 최초 300억 돌파·역대 최장 11년 비FA 다년계약 (옵션 포함)',
  },
  // 2025
  {
    id: 'kangbh-2025-hanwha',
    playerId: '68050',
    name: '강백호',
    playerType: 'HITTER',
    position: '지명타자',
    contractType: 'FA',
    moveType: '이적',
    fromTeam: 'KT',
    toTeam: 'HANWHA',
    signedDate: '2025-11',
    startYear: 2026,
    endYear: 2029,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 100,
    highlight: '2026 FA 시장 최대어 한화 전격 이적 (계약금 50억·연봉 30억·옵션 20억)',
  },
  {
    id: 'parkch-2025-doosan',
    playerId: '64646',
    name: '박찬호',
    playerType: 'HITTER',
    position: '유격수',
    contractType: 'FA',
    moveType: '이적',
    fromTeam: 'KIA',
    toTeam: 'DOOSAN',
    signedDate: '2025-11',
    startYear: 2026,
    endYear: 2029,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 80,
    highlight: '2026 FA 1호 계약, 두산 유격수 보강 (계약금 50억·연봉 28억·옵션 2억)',
  },
  // 2024
  {
    id: 'ryu-2024-hanwha',
    playerId: '76715',
    name: '류현진',
    playerType: 'PITCHER',
    position: '선발',
    contractType: 'NON_FA',
    moveType: '해외복귀',
    fromTeam: 'HANWHA',
    toTeam: 'HANWHA',
    signedDate: '2024-02',
    startYear: 2024,
    endYear: 2031,
    totalYears: 8,
    yearsLabel: '8년',
    totalEok: 170,
    isRecordAtSigning: true,
    highlight: 'MLB 11년 커리어 후 친정 복귀, 당시 KBO 역대 최고액(170억) 경신',
  },
  {
    id: 'choij-2024-ssg',
    playerId: '75847',
    name: '최정',
    playerType: 'HITTER',
    position: '3루수',
    contractType: 'FA',
    moveType: '잔류',
    fromTeam: 'SSG',
    toTeam: 'SSG',
    signedDate: '2024-11',
    startYear: 2025,
    endYear: 2028,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 110,
    highlight: '3번째 FA 전액 보장 110억 (계약금 30억·연봉 80억), FA 누적 302억 돌파',
  },
  {
    id: 'koyp-2024-kt',
    playerId: '64001',
    name: '고영표',
    playerType: 'PITCHER',
    position: '선발',
    contractType: 'NON_FA',
    moveType: '잔류',
    fromTeam: 'KT',
    toTeam: 'KT',
    signedDate: '2024-01',
    startYear: 2024,
    endYear: 2028,
    totalYears: 5,
    yearsLabel: '5년',
    totalEok: 107,
    highlight: 'KT 위즈 창단 최초 비FA 다년계약 (보장 95억·옵션 12억)',
  },
  {
    id: 'eumsb-2024-hanwha',
    playerId: '65056',
    name: '엄상백',
    playerType: 'PITCHER',
    position: '선발',
    contractType: 'FA',
    moveType: '이적',
    fromTeam: 'KT',
    toTeam: 'HANWHA',
    signedDate: '2024-11',
    startYear: 2025,
    endYear: 2028,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 78,
    highlight: '2025 FA 선발 최대어 한화 이적 (계약금 34억·연봉 32.5억·옵션 11.5억)',
  },
  // 2023
  {
    id: 'ohjh-2023-lg',
    playerId: '79109',
    name: '오지환',
    playerType: 'HITTER',
    position: '유격수',
    contractType: 'FA',
    moveType: '잔류',
    fromTeam: 'LG',
    toTeam: 'LG',
    signedDate: '2023-12',
    startYear: 2024,
    endYear: 2029,
    totalYears: 6,
    yearsLabel: '6년',
    totalEok: 124,
    highlight: '2023 한국시리즈 MVP 우승 주장, LG 역대 최장 6년 FA 잔류 (보장 100억·옵션 24억)',
  },
  // 2022
  {
    id: 'yangyj-2022-doosan',
    playerId: '76232',
    name: '양의지',
    playerType: 'HITTER',
    position: '포수',
    contractType: 'FA',
    moveType: '이적',
    fromTeam: 'NC',
    toTeam: 'DOOSAN',
    signedDate: '2022-11',
    startYear: 2023,
    endYear: 2028,
    totalYears: 6,
    yearsLabel: '4+2년',
    totalEok: 152,
    isRecordAtSigning: true,
    highlight: '4년 만의 친정 두산 복귀, 당시 KBO 역대 최고 총액(152억) 경신',
  },
  {
    id: 'kimkh-2022-ssg',
    playerId: '77829',
    name: '김광현',
    playerType: 'PITCHER',
    position: '선발',
    contractType: 'NON_FA',
    moveType: '해외복귀',
    fromTeam: 'SSG',
    toTeam: 'SSG',
    signedDate: '2022-03',
    startYear: 2022,
    endYear: 2025,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 151,
    isRecordAtSigning: true,
    highlight: 'MLB 복귀 당시 역대 최고액(151억)·최고 연평균(37.75억) 경신 및 2022 와이어 투 와이어 우승 견인',
  },
  {
    id: 'parkmw-2022-nc',
    playerId: '62907',
    name: '박민우',
    playerType: 'HITTER',
    position: '2루수',
    contractType: 'FA',
    moveType: '잔류',
    fromTeam: 'NC',
    toTeam: 'NC',
    signedDate: '2022-11',
    startYear: 2023,
    endYear: 2030,
    totalYears: 8,
    yearsLabel: '5+3년',
    totalEok: 140,
    highlight: 'KBO 최초 8년(5+3년) 장기 FA 계약, NC 프랜차이즈 원클럽맨 선언',
  },
  {
    id: 'koocm-2022-nc',
    playerId: '65933',
    name: '구창모',
    playerType: 'PITCHER',
    position: '선발',
    contractType: 'NON_FA',
    moveType: '잔류',
    fromTeam: 'NC',
    toTeam: 'NC',
    signedDate: '2022-12',
    startYear: 2023,
    endYear: 2029,
    totalYears: 7,
    yearsLabel: '6+1년',
    totalEok: 132,
    highlight: '토종 좌완 에이스 6+1년 최대 132억 비FA 장기 계약 (군 복무 기간 별도)',
  },
  {
    id: 'koo-2022-samsung',
    playerId: '62404',
    name: '구자욱',
    playerType: 'HITTER',
    position: '외야수',
    contractType: 'NON_FA',
    moveType: '잔류',
    fromTeam: 'SAMSUNG',
    toTeam: 'SAMSUNG',
    signedDate: '2022-02',
    startYear: 2022,
    endYear: 2026,
    totalYears: 5,
    yearsLabel: '5년',
    totalEok: 120,
    highlight: '삼성 최초 100억대 비FA 다년계약, 마지막 해 2026 타격왕·통합우승·KS MVP 달성',
  },
  {
    id: 'chaees-2022-hanwha',
    playerId: '79192',
    name: '채은성',
    playerType: 'HITTER',
    position: '1루수',
    contractType: 'FA',
    moveType: '이적',
    fromTeam: 'LG',
    toTeam: 'HANWHA',
    signedDate: '2022-11',
    startYear: 2023,
    endYear: 2028,
    totalYears: 6,
    yearsLabel: '6년',
    totalEok: 90,
    highlight: '한화 리빌딩 종료·외부 FA 큰손 전환의 신호탄 (계약금 36억·연봉 44억·옵션 10억)',
  },
  {
    id: 'parksw-2022-lotte',
    playerId: '64021',
    name: '박세웅',
    playerType: 'PITCHER',
    position: '선발',
    contractType: 'NON_FA',
    moveType: '잔류',
    fromTeam: 'LOTTE',
    toTeam: 'LOTTE',
    signedDate: '2022-10',
    startYear: 2023,
    endYear: 2027,
    totalYears: 5,
    yearsLabel: '5년',
    totalEok: 90,
    highlight: '롯데 구단 최초 비FA 다년계약 (보장 70억·옵션 20억)',
  },
  {
    id: 'yookn-2022-lotte',
    playerId: '61102',
    name: '유강남',
    playerType: 'HITTER',
    position: '포수',
    contractType: 'FA',
    moveType: '이적',
    fromTeam: 'LG',
    toTeam: 'LOTTE',
    signedDate: '2022-11',
    startYear: 2023,
    endYear: 2026,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 80,
    highlight: '포수 FA 대이동의 중심, 롯데 주전 포수 보강 (계약금 40억·연봉 34억·옵션 6억)',
  },
  // 2021
  {
    id: 'nasb-2021-kia',
    playerId: '62947',
    name: '나성범',
    playerType: 'HITTER',
    position: '외야수',
    contractType: 'FA',
    moveType: '이적',
    fromTeam: 'NC',
    toTeam: 'KIA',
    signedDate: '2021-12',
    startYear: 2022,
    endYear: 2027,
    totalYears: 6,
    yearsLabel: '6년',
    totalEok: 150,
    highlight: '이대호와 역대 FA 최고액 타이(150억), 고향 광주 KIA 이적 및 2024 통합우승 주장',
  },
  {
    id: 'kimhs-2021-lg',
    playerId: '76290',
    name: '김현수',
    playerType: 'HITTER',
    position: '외야수',
    contractType: 'FA',
    moveType: '잔류',
    fromTeam: 'LG',
    toTeam: 'LG',
    signedDate: '2021-12',
    startYear: 2022,
    endYear: 2027,
    totalYears: 6,
    yearsLabel: '4+2년',
    totalEok: 115,
    highlight: '2회 연속 115억 FA 계약, LG 29년 만의 2023 통합우승·2025 우승 주역',
  },
  {
    id: 'kimjh-2021-doosan',
    playerId: '78224',
    name: '김재환',
    playerType: 'HITTER',
    position: '외야수',
    contractType: 'FA',
    moveType: '잔류',
    fromTeam: 'DOOSAN',
    toTeam: 'DOOSAN',
    signedDate: '2021-12',
    startYear: 2022,
    endYear: 2025,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 115,
    highlight: '두산 4번 타자 잔류 (계약금 55억·연봉 55억·옵션 5억)',
  },
  {
    id: 'yanghj-2021-kia',
    playerId: '77637',
    name: '양현종',
    playerType: 'PITCHER',
    position: '선발',
    contractType: 'FA',
    moveType: '해외복귀',
    fromTeam: 'KIA',
    toTeam: 'KIA',
    signedDate: '2021-12',
    startYear: 2022,
    endYear: 2025,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 103,
    highlight: 'MLB 도전 후 친정 KIA 복귀, 4년 연속 170이닝·2024 통합우승 이끈 레전드',
  },
  {
    id: 'parkkw-2021-nc',
    playerId: '79215',
    name: '박건우',
    playerType: 'HITTER',
    position: '외야수',
    contractType: 'FA',
    moveType: '이적',
    fromTeam: 'DOOSAN',
    toTeam: 'NC',
    signedDate: '2021-12',
    startYear: 2022,
    endYear: 2027,
    totalYears: 6,
    yearsLabel: '6년',
    totalEok: 100,
    highlight: 'NC 외야 재편의 핵심 100억 클럽 가입 (계약금 40억·연봉 54억·옵션 6억)',
  },
  // 2018
  {
    id: 'yangyj-2018-nc',
    playerId: '76232',
    name: '양의지',
    playerType: 'HITTER',
    position: '포수',
    contractType: 'FA',
    moveType: '이적',
    fromTeam: 'DOOSAN',
    toTeam: 'NC',
    signedDate: '2018-12',
    startYear: 2019,
    endYear: 2022,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 125,
    highlight: '포수 역대 최고액 경신, 2020 NC 창단 첫 통합우승·한국시리즈 MVP를 안긴 전설적 FA',
  },
  {
    id: 'choij-2018-sk',
    playerId: '75847',
    name: '최정',
    playerType: 'HITTER',
    position: '3루수',
    contractType: 'FA',
    moveType: '잔류',
    fromTeam: 'SSG',
    toTeam: 'SSG',
    signedDate: '2018-12',
    startYear: 2019,
    endYear: 2024,
    totalYears: 6,
    yearsLabel: '6년',
    totalEok: 106,
    highlight: 'KBO 최초 6년 장기 FA 계약, 기간 중 통산 홈런 신기록 달성 및 2022 통합우승',
  },
  // 2017
  {
    id: 'leedh-2017-lotte',
    playerId: '71564',
    name: '이대호',
    playerType: 'HITTER',
    position: '1루수',
    contractType: 'FA',
    moveType: '해외복귀',
    fromTeam: 'LOTTE',
    toTeam: 'LOTTE',
    signedDate: '2017-01',
    startYear: 2017,
    endYear: 2020,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 150,
    isRecordAtSigning: true,
    highlight: 'NPB·MLB 거쳐 친정 롯데 복귀, 단숨에 KBO 150억 시대 개막 (당시 역대 최고액)',
  },
  {
    id: 'kimhs-2017-lg',
    playerId: '76290',
    name: '김현수',
    playerType: 'HITTER',
    position: '외야수',
    contractType: 'FA',
    moveType: '해외복귀',
    fromTeam: 'DOOSAN',
    toTeam: 'LG',
    signedDate: '2017-12',
    startYear: 2018,
    endYear: 2021,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 115,
    highlight: 'MLB 복귀하며 잠실 라이벌 LG 이적, 첫해 타격왕(.362) 등극',
  },
  {
    id: 'sonas-2017-lotte',
    playerId: '77532',
    name: '손아섭',
    playerType: 'HITTER',
    position: '외야수',
    contractType: 'FA',
    moveType: '잔류',
    fromTeam: 'LOTTE',
    toTeam: 'LOTTE',
    signedDate: '2017-11',
    startYear: 2018,
    endYear: 2021,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 98,
    highlight: '롯데 프랜차이즈 외야수 잔류 (계약금 40억·연봉 58억)',
  },
  // 2016
  {
    id: 'choihw-2016-kia',
    playerId: '72443',
    name: '최형우',
    playerType: 'HITTER',
    position: '외야수',
    contractType: 'FA',
    moveType: '이적',
    fromTeam: 'SAMSUNG',
    toTeam: 'KIA',
    signedDate: '2016-11',
    startYear: 2017,
    endYear: 2020,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 100,
    isRecordAtSigning: true,
    highlight: 'KBO 역사상 최초의 "FA 100억 시대" 개막, 이적 첫해 2017 KIA 통합우승 견인',
  },
  // 2015
  {
    id: 'parksm-2015-nc',
    playerId: '74465',
    name: '박석민',
    playerType: 'HITTER',
    position: '3루수',
    contractType: 'FA',
    moveType: '이적',
    fromTeam: 'SAMSUNG',
    toTeam: 'NC',
    signedDate: '2015-11',
    startYear: 2016,
    endYear: 2019,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 96,
    isRecordAtSigning: true,
    highlight: '100억 고지 직전 96억으로 당시 KBO 역대 최고액 경신',
  },
  {
    id: 'yoonsm-2015-kia',
    playerId: '75620',
    name: '윤석민',
    playerType: 'PITCHER',
    position: '투수',
    contractType: 'FA',
    moveType: '해외복귀',
    fromTeam: 'KIA',
    toTeam: 'KIA',
    signedDate: '2015-03',
    startYear: 2015,
    endYear: 2018,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 90,
    isRecordAtSigning: true,
    highlight: '미국 마이너리그 후 복귀하며 투수 최초 90억 시대 개막',
  },
  // 2014
  {
    id: 'choij-2014-sk',
    playerId: '75847',
    name: '최정',
    playerType: 'HITTER',
    position: '3루수',
    contractType: 'FA',
    moveType: '잔류',
    fromTeam: 'SSG',
    toTeam: 'SSG',
    signedDate: '2014-11',
    startYear: 2015,
    endYear: 2018,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 86,
    isRecordAtSigning: true,
    highlight: '장원준(84억) 기록을 며칠 만에 갈아치운 당시 역대 최고액(86억) & 2018 우승',
  },
  {
    id: 'jangwj-2014-doosan',
    playerId: '74513',
    name: '장원준',
    playerType: 'PITCHER',
    position: '선발',
    contractType: 'FA',
    moveType: '이적',
    fromTeam: 'LOTTE',
    toTeam: 'DOOSAN',
    signedDate: '2014-11',
    startYear: 2015,
    endYear: 2018,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 84,
    isRecordAtSigning: true,
    highlight: '투수 최초 FA 80억 시대 개막, 두산 2015~2016 한국시리즈 2연패 핵심 에이스',
  },
  // 2013
  {
    id: 'kangmh-2013-lotte',
    playerId: '74540',
    name: '강민호',
    playerType: 'HITTER',
    position: '포수',
    contractType: 'FA',
    moveType: '잔류',
    fromTeam: 'LOTTE',
    toTeam: 'LOTTE',
    signedDate: '2013-11',
    startYear: 2014,
    endYear: 2017,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 75,
    isRecordAtSigning: true,
    highlight: '심정수(60억) 이후 8년 만에 최고액 경신, KBO 70억 시대와 포수 대형 FA 개막',
  },
  // 2011
  {
    id: 'leetk-2011-kiwoom',
    playerId: '73342',
    name: '이택근',
    playerType: 'HITTER',
    position: '외야수',
    contractType: 'FA',
    moveType: '이적',
    fromTeam: 'LG',
    toTeam: 'KIWOOM',
    signedDate: '2011-11',
    startYear: 2012,
    endYear: 2015,
    totalYears: 4,
    yearsLabel: '4년',
    totalEok: 50,
    highlight: '2008~2010 다년계약 금지 해제 직후 첫 50억대 대형 FA 복귀 계약',
  },
];

/**
 * 2008~2026 KBO 단일 계약 최고액 변천사(인플레이션 타임라인).
 */
export const FA_INFLATION_TIMELINE: readonly InflationMilestone[] = [
  {
    year: 2011,
    signedDate: '2011-11',
    playerName: '이택근',
    playerId: '73342',
    teamCode: 'KIWOOM',
    totalEok: 50,
    yearsLabel: '4년',
    contractType: 'FA',
    note: '다년계약 재허용 후 50억',
  },
  {
    year: 2013,
    signedDate: '2013-11',
    playerName: '강민호',
    playerId: '74540',
    teamCode: 'LOTTE',
    totalEok: 75,
    yearsLabel: '4년',
    contractType: 'FA',
    note: '8년 만에 최고액 경신',
  },
  {
    year: 2014,
    signedDate: '2014-11',
    playerName: '최정',
    playerId: '75847',
    teamCode: 'SSG',
    totalEok: 86,
    yearsLabel: '4년',
    contractType: 'FA',
    note: '80억 시대 (장원준 84억→최정 86억)',
  },
  {
    year: 2015,
    signedDate: '2015-11',
    playerName: '박석민',
    playerId: '74465',
    teamCode: 'NC',
    totalEok: 96,
    yearsLabel: '4년',
    contractType: 'FA',
    note: '100억 문턱 96억',
  },
  {
    year: 2016,
    signedDate: '2016-11',
    playerName: '최형우',
    playerId: '72443',
    teamCode: 'KIA',
    totalEok: 100,
    yearsLabel: '4년',
    contractType: 'FA',
    note: 'KBO 최초 100억 돌파',
  },
  {
    year: 2017,
    signedDate: '2017-01',
    playerName: '이대호',
    playerId: '71564',
    teamCode: 'LOTTE',
    totalEok: 150,
    yearsLabel: '4년',
    contractType: 'FA',
    note: '150억 시대 개막',
  },
  {
    year: 2022,
    signedDate: '2022-11',
    playerName: '양의지',
    playerId: '76232',
    teamCode: 'DOOSAN',
    totalEok: 152,
    yearsLabel: '4+2년',
    contractType: 'FA',
    note: '김광현(151억)→양의지(152억)',
  },
  {
    year: 2024,
    signedDate: '2024-02',
    playerName: '류현진',
    playerId: '76715',
    teamCode: 'HANWHA',
    totalEok: 170,
    yearsLabel: '8년',
    contractType: 'NON_FA',
    note: 'MLB 복귀 170억 신기록',
  },
  {
    year: 2026,
    signedDate: '2026-02',
    playerName: '노시환',
    playerId: '69737',
    teamCode: 'HANWHA',
    totalEok: 307,
    yearsLabel: '11년',
    contractType: 'NON_FA',
    note: '최초 300억 돌파 (비FA 11년)',
  },
  {
    year: 2026,
    signedDate: '2026-12',
    playerName: '구자욱',
    playerId: '62404',
    teamCode: 'SSG',
    totalEok: 308,
    yearsLabel: '8년',
    contractType: 'FA',
    note: 'FA 역대 최고 총액 (308억)',
  },
  {
    year: 2026,
    signedDate: '2026-12',
    playerName: '김주원',
    playerId: '51907',
    teamCode: 'NC',
    totalEok: 310,
    yearsLabel: '10년',
    contractType: 'NON_FA',
    note: '단일 계약 역대 최고액 310억 (비FA 10년)',
  },
];

export const CUMULATIVE_MONEY_LEADERS: readonly CumulativeMoneyLeader[] = [
  {
    rank: 1,
    playerId: '62404',
    name: '구자욱',
    latestTeam: 'SSG',
    totalEok: 428,
    breakdown: '2022 삼성 비FA 120억 + 2026 SSG FA 308억',
  },
  {
    rank: 2,
    playerId: '51907',
    name: '김주원',
    latestTeam: 'NC',
    totalEok: 310,
    breakdown: '2026 NC 비FA 다년 10년 310억 (단일 최고액)',
  },
  {
    rank: 3,
    playerId: '69737',
    name: '노시환',
    latestTeam: 'HANWHA',
    totalEok: 307,
    breakdown: '2026 한화 비FA 다년 11년 307억',
  },
  {
    rank: 4,
    playerId: '75847',
    name: '최정',
    latestTeam: 'SSG',
    totalEok: 302,
    breakdown: '2014 86억 + 2018 106억 + 2024 110억 (FA 3회)',
  },
  {
    rank: 5,
    playerId: '76232',
    name: '양의지',
    latestTeam: 'DOOSAN',
    totalEok: 290,
    breakdown: '2018 NC 125억 + 2022 두산 152억 등 누적',
  },
];

function classifyContractValue(
  costPerWarEok: number | null,
  totalWar: number | null,
  warSeasons: number,
): ContractValueGrade | null {
  if (warSeasons < 1 || totalWar === null) return null;
  if (totalWar < 1.0 || costPerWarEok === null) return '아쉬움';
  if (costPerWarEok <= 6.0) return '초혜자';
  if (costPerWarEok <= 9.0) return '만족';
  if (costPerWarEok <= 13.0) return '보통';
  return '아쉬움';
}

export function evaluateContractPerformance(
  seed: HistoricalMegaContractSeed,
  asOfYear = SNAPSHOT_MAX_YEAR,
): HistoricalMegaContractItem {
  const aavEok = Number((seed.totalEok / seed.totalYears).toFixed(1));

  if (seed.startYear > asOfYear) {
    return {
      ...seed,
      aavEok,
      status: 'UPCOMING',
      elapsedSeasons: 0,
      warSeasons: 0,
      performanceSummary: null,
      totalWar: null,
      proRatedCostEok: null,
      costPerWarEok: null,
      valueGrade: null,
    };
  }

  const lastTrackedYear = Math.min(seed.endYear, asOfYear);
  const elapsedSeasons = lastTrackedYear - seed.startYear + 1;
  const status: MegaContractStatus = seed.endYear <= asOfYear ? 'COMPLETED' : 'ACTIVE';

  let games = 0;
  let hits = 0;
  let homeRuns = 0;
  let rbi = 0;
  let avgWeightedSum = 0;
  let avgGamesWeight = 0;

  let wins = 0;
  let losses = 0;
  let saves = 0;
  let strikeouts = 0;
  let eraWeightedSum = 0;
  let eraGamesWeight = 0;

  let warSum = 0;
  let warSeasons = 0;
  let activeAppearances = 0;

  for (let y = seed.startYear; y <= lastTrackedYear; y += 1) {
    const snap = getSeasonSnapshot(y);
    if (!snap) continue;
    if (y >= ADVANCED_FROM) warSeasons += 1;

    if (seed.playerType === 'HITTER') {
      const row = snap.hitters.find((h) => h.playerId === seed.playerId);
      if (!row) continue;
      activeAppearances += 1;
      games += row.games;
      hits += row.hits;
      homeRuns += row.homeRuns;
      rbi += row.rbi;
      avgWeightedSum += row.avg * row.games;
      avgGamesWeight += row.games;
      if (y >= ADVANCED_FROM) warSum += row.war;
    } else {
      const row = snap.pitchers.find((p) => p.playerId === seed.playerId);
      if (!row) continue;
      activeAppearances += 1;
      games += row.games;
      wins += row.wins;
      losses += row.losses;
      saves += row.saves;
      strikeouts += row.strikeouts;
      eraWeightedSum += row.era * row.games;
      eraGamesWeight += row.games;
      if (y >= ADVANCED_FROM) warSum += row.war;
    }
  }

  let performanceSummary: string | null = null;
  if (activeAppearances > 0) {
    if (seed.playerType === 'HITTER') {
      const approxAvg = avgGamesWeight > 0 ? (avgWeightedSum / avgGamesWeight).toFixed(3).replace(/^0/, '') : '.000';
      performanceSummary = `${games}경기 · ${hits.toLocaleString('ko-KR')}안타 · ${homeRuns}홈런 · ${rbi}타점 (평균 타율 ${approxAvg})`;
    } else {
      const approxEra = eraGamesWeight > 0 ? (eraWeightedSum / eraGamesWeight).toFixed(2) : '-';
      const svText = saves > 0 ? ` ${saves}세이브` : '';
      performanceSummary = `${games}경기 · ${wins}승 ${losses}패${svText} · ${strikeouts}K (평균 ERA ${approxEra})`;
    }
  } else {
    performanceSummary = '계약 기간 1군 공식 출장 기록 없음';
  }

  // 2017년 이전 시작 계약은 앞선 시즌의 공식 WAR가 비어 왜곡되므로 전 시즌 WAR가 있는 2017+ 계약만 가성비를 산출한다.
  const fullWarAvailable = seed.startYear >= ADVANCED_FROM && warSeasons > 0;
  const totalWar = fullWarAvailable ? Number(warSum.toFixed(2)) : null;
  const proRatedCostEok =
    fullWarAvailable ? Number(((seed.totalEok * warSeasons) / seed.totalYears).toFixed(1)) : null;
  const costPerWarEok =
    proRatedCostEok !== null && totalWar !== null && totalWar >= 1.0
      ? Number((proRatedCostEok / totalWar).toFixed(1))
      : null;
  const valueGrade = fullWarAvailable
    ? classifyContractValue(costPerWarEok, totalWar, warSeasons)
    : null;

  return {
    ...seed,
    aavEok,
    status,
    elapsedSeasons,
    warSeasons,
    performanceSummary,
    totalWar,
    proRatedCostEok,
    costPerWarEok,
    valueGrade,
  };
}

let cachedArchive: HistoricalFAArchive | null = null;

export function buildHistoricalFAArchive(): HistoricalFAArchive {
  if (cachedArchive) return cachedArchive;

  const contracts = HISTORICAL_MEGA_CONTRACTS.map((seed) => evaluateContractPerformance(seed)).sort(
    (a, b) => b.totalEok - a.totalEok || b.aavEok - a.aavEok,
  );

  const highestTotal = contracts[0];
  const highestAav = [...contracts].sort((a, b) => b.aavEok - a.aavEok || b.totalEok - a.totalEok)[0];
  const bestValue =
    contracts
      .filter((c) => c.warSeasons >= 2 && c.costPerWarEok !== null && (c.totalWar ?? 0) >= 8)
      .sort((a, b) => (a.costPerWarEok ?? 999) - (b.costPerWarEok ?? 999))[0] ?? null;

  cachedArchive = {
    fromYear: 2008,
    toYear: SNAPSHOT_MAX_YEAR,
    contracts,
    inflationTimeline: [...FA_INFLATION_TIMELINE],
    cumulativeLeaders: [...CUMULATIVE_MONEY_LEADERS],
    summary: {
      totalContracts: contracts.length,
      club100Count: contracts.filter((c) => c.totalEok >= 100).length,
      highestTotal,
      highestAav,
      bestValue,
    },
  };

  return cachedArchive;
}

export function formatContractMoveLabel(item: HistoricalMegaContractItem): string {
  const from = TEAM_ASSETS[item.fromTeam].shortName;
  const to = TEAM_ASSETS[item.toTeam].shortName;
  if (item.moveType === '이적') return `${from} → ${to} 이적`;
  if (item.moveType === '해외복귀') {
    return item.fromTeam !== item.toTeam ? `해외 → ${to} 이적` : `${to} 해외복귀`;
  }
  return `${to} 잔류`;
}
