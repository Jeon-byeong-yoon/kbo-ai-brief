import { TEAM_ASSETS, TEAM_CODES, type TeamCode } from '@/lib/team-assets';

export interface ChatLink {
  label: string;
  href: string;
}

export interface ChatFaqEntry {
  id: string;
  keywords: readonly string[];
  title: string;
  summary: string;
  rows?: Array<{ label: string; sublabel?: string; value: string }>;
  links: ChatLink[];
  followUps: string[];
}

export const CHAT_FAQ_ENTRIES: readonly ChatFaqEntry[] = [
  {
    id: 'app-features',
    keywords: [
      '어떤 기능',
      '무슨 기능',
      '기능이 있',
      '기능 알려',
      '기능 설명',
      '기능 소개',
      '기능 한눈에',
      '뭐 할 수',
      '뭘 할 수',
      '뭐가 있',
      '처음',
      '가이드',
      '사용법',
      '메뉴 설명',
      '메뉴 안내',
      '뭐하는',
      '어떤 앱',
    ],
    title: 'KBO AI Brief 주요 기능 한눈에 보기',
    summary:
      '2008–2026 공식 기록부터 2027 순위 예측·외인 3+1·주전 뎁스 차트·실시간 FA 시장까지 한곳에서 보는 야구 데이터 웹앱입니다. 궁금한 메뉴를 눌러 바로 이동해 보세요!',
    rows: [
      {
        label: '홈 대시보드',
        sublabel: '실시간 경기 스코어 · 월별 일정 · 순위표/매직넘버 · MY 팀 고정',
        value: '/',
      },
      {
        label: '2027 순위 예측 · 외인 3+1',
        sublabel: '스토브리그 WAR 반영 20,000회 시뮬 · 구단별 외인 3+1 실시간 감지',
        value: '/predictions',
      },
      {
        label: '구단 분석 · 2027 뎁스 차트',
        sublabel: '2027 예상 주전·후보 명단 · 19년 역사 · 베스트 10 · 역대 팀 WAR 100시즌',
        value: '/teams',
      },
      {
        label: 'FA 시장 · 역대 대형 계약',
        sublabel: '실시간 FA 자동 감지 · 단장 시뮬레이터 · 김주원 310억 등 역대 100억 클럽',
        value: '/fa',
      },
      {
        label: '기록실 · 통산 랭킹',
        sublabel: '2008–2026 타이틀 홀더 · 골든글러브 · 시대 변천사 · 통산 Top 20 & 대기록',
        value: '/records',
      },
      {
        label: '포스트시즌 · 선수 비교',
        sublabel: '12개년 사다리 대진표 · 왕조 드림 매치 · ERA+/OPS+ & 투수 203명 구종 비교',
        value: '/postseason',
      },
    ],
    links: [
      { label: '2027 순위·외인 3+1 →', href: '/predictions' },
      { label: '구단 뎁스 차트 →', href: '/teams/LG#depth-chart' },
      { label: 'FA 시장 →', href: '/fa' },
      { label: '기록실 →', href: '/records' },
      { label: '포스트시즌 →', href: '/postseason' },
      { label: '선수 비교 →', href: '/compare' },
    ],
    followUps: [
      '휴대폰 앱 어떻게 설치해?',
      '2027 우승 확률 Top 5',
      '외국인 아직 미정인 팀 모아줘',
      '역대 최고액 FA Top 5',
    ],
  },
  {
    id: 'pwa-install',
    keywords: [
      '앱 설치',
      '앱으로',
      '홈 화면',
      'pwa',
      '아이폰',
      '안드로이드',
      '설치 방법',
      '어떻게 설치',
      '설치해',
      '휴대폰 앱',
      '모바일 앱',
      '어플',
      '폰으로',
      '깔아',
    ],
    title: '휴대폰 앱(PWA) 설치 방법',
    summary:
      '별도 앱스토어 다운로드 없이 브라우저에서 10초 만에 전체 화면 앱으로 설치할 수 있으며, 웹과 동일한 최신 데이터가 자동 반영됩니다.',
    rows: [
      { label: '아이폰 (Safari)', sublabel: '하단 공유(□↑) 버튼', value: '홈 화면에 추가' },
      { label: '안드로이드 (Chrome)', sublabel: '하단 배너 또는 메뉴(⋮)', value: '앱 설치 / 홈 화면 추가' },
      { label: '모바일 하단 메뉴', sublabel: '홈·기록실·포스트시즌·FA·더보기', value: '5탭 네비게이션 자동 전환' },
    ],
    links: [
      { label: '홈 대시보드', href: '/' },
      { label: '2027 순위 예측 보기', href: '/predictions' },
    ],
    followUps: ['2027 우승 확률 1위 팀은?', '외국인 아직 미정인 팀 모아줘', '역대 팀 WAR 1위 누구야?'],
  },
  {
    id: 'war-source',
    keywords: ['스탯티즈', 'swar', 'war 출처', '어디서 가져', 'war 차이', '왜 달라', '스포츠투아이'],
    title: 'WAR 데이터 출처 및 스탯티즈와의 차이',
    summary:
      '이 앱의 모든 선수·팀 WAR은 네이버 스포츠 KBO API가 스포츠투아이(Sports2i)로부터 연동해 제공하는 공식 WAR 수치입니다.',
    rows: [
      { label: '데이터 출처', sublabel: '공식 기록 연동', value: '네이버 스포츠 (Sports2i WAR)' },
      { label: '타자·투수 동시 공개 구간', sublabel: '팀 합산 WAR 기준', value: '2017–2026 (10개년 · 100팀-시즌)' },
      { label: '스탯티즈(sWAR)와 차이', sublabel: '투·타 배분 비중 및 수비/파크팩터 차이', value: '산출 공식 차이로 소폭 상이' },
    ],
    links: [
      { label: '구단 팀 WAR 아카이브', href: '/teams/LG' },
      { label: '연도별 기록실', href: '/records' },
    ],
    followUps: ['역대 팀 WAR 1위 누구야?', '2018 두산 팀 WAR 알려줘', '2026 타자 WAR 1위'],
  },
  {
    id: 'preview-2027-method',
    keywords: ['2027 계산', '어떻게 계산', '예측 방식', '예상 순위 공식', '시뮬레이션 방식', '우승 확률 계산'],
    title: '2027 예상 순위 · 우승 확률 산출 방식',
    summary:
      '각 구단의 2026 정규시즌 공식 팀 WAR(타자+투수)에서 이번 스토브리그 확정 영입 선수의 2026 WAR을 더하고 이탈 선수의 WAR을 뺀 뒤, 20% 평균 회귀를 적용해 144경기와 5강 포스트시즌을 20,000회 시뮬레이션합니다.',
    rows: [
      { label: '출발 전력', sublabel: '2026 공식 스냅샷', value: '팀 타자 WAR + 투수 WAR' },
      { label: '스토브리그 반영', sublabel: 'FA·보상선수·트레이드·방출영입', value: '영입(+WAR) · 이탈(-WAR)' },
      { label: '미계약 FA 시나리오', sublabel: '상단 토글 지원', value: '원소속 잔류 / 이탈 차감 비교' },
      { label: '신규 외인·신인', sublabel: '지어내지 않는 원칙', value: '임의 WAR 미가산 · 3+1 보드 병기' },
    ],
    links: [{ label: '2027 시즌 프리뷰 열기', href: '/predictions' }],
    followUps: ['2027 우승 확률 Top 5', '스토브리그 WAR 최대 상승 팀', '외국인 아직 미정인 팀 모아줘'],
  },
  {
    id: 'where-team-war',
    keywords: ['팀 war 어디', '역대 팀 war 어디', '구단 war 어디', '베스트10 어디', '역대 기록 어디'],
    title: '구단별 팀 WAR · 역대 베스트 10 위치 안내',
    summary:
      '상단 [구단 분석] 또는 모바일 하단 [더보기 → 내 구단 역사·베스트10]에서 원하는 구단을 선택하면 19년 순위 타임라인, 프랜차이즈 베스트 10, 연도별 타자/투수 팀 WAR, 역대 KBO 100시즌 종합 순위를 한 화면에서 볼 수 있습니다.',
    rows: [
      { label: 'PC 웹 경로', sublabel: '상단 메뉴', value: '구단 분석 → 구단 선택' },
      { label: '모바일 앱 경로', sublabel: '하단 5탭 바', value: '더보기 → 구단 역사·베스트10' },
      { label: '단축키 검색', sublabel: '전 화면 공통', value: 'Cmd+K (Ctrl+K) → 구단명 입력' },
    ],
    links: [
      { label: 'LG 구단 분석 보기', href: '/teams/LG' },
      { label: '삼성 구단 분석 보기', href: '/teams/SAMSUNG' },
    ],
    followUps: ['역대 팀 WAR 1위 누구야?', 'LG 역대 베스트10', '삼성 역대 최고 팀 WAR'],
  },
  {
    id: 'era-ops-plus',
    keywords: ['era+', 'ops+', '시대 보정', '이알에이 플러스', '오피에스 플러스'],
    title: '시대 보정 지표 (ERA+ / OPS+) 설명',
    summary:
      '시즌마다 크게 달라지는 타고투저·투고타저 환경을 공정하게 비교하기 위해, 해당 선수가 뛴 시즌의 리그 평균을 100으로 환산한 지표입니다.',
    rows: [
      { label: '100 기준선', sublabel: '리그 평균과 동일', value: '100 = 해당 시즌 리그 평균' },
      { label: 'OPS+ 150', sublabel: '타자 공격력', value: '리그 평균 대비 50% 뛰어난 OPS' },
      { label: 'ERA+ 150', sublabel: '투수 억제력 (높을수록 우수)', value: '리그 평균 대비 50% 뛰어난 실점 억제' },
    ],
    links: [
      { label: '선수 비교 페이지', href: '/compare' },
      { label: '시대 변천사 (2008–2026)', href: '/records?tab=LEAGUE_TRENDS' },
    ],
    followUps: ['2026 오스틴 딘 성적', '원태인 구종 알려줘', '2026 타자 WAR 1위'],
  },
  {
    id: 'dream-match',
    keywords: ['드림 매치', '드림매치', '가상 대결', '왕조 대결', '가상 시리즈'],
    title: '역대 왕조 드림 매치 시뮬레이터 사용법',
    summary:
      '2008–2026 서로 다른 연도의 우승팀이나 강팀(예: 2026 삼성 vs 2024 KIA, 2025 LG vs 2022 SSG)을 골라 한국시리즈·플레이오프·와일드카드 승률과 차전별 스코어 분포를 정확하게 계산합니다.',
    links: [{ label: '드림 매치 바로가기', href: '/postseason?sim=1' }],
    followUps: ['2026 한국시리즈 우승팀은?', '2015–2026 우승팀 목록', '역대 팀 WAR 1위 누구야?'],
  },
  {
    id: 'fa-live-how',
    keywords: ['fa 자동', '실시간 감지', '루머', '어떻게 감지', '단장 시뮬'],
    title: 'FA 시장 실시간 감지 & 단장 시뮬레이터 안내',
    summary:
      'FA 시장(`/fa`)은 Google News 한국 야구 피드에서 독립 언론사 2곳 이상이 동일한 구단·계약 조건으로 확정 보도할 때만 신규 계약을 자동 반영하며, 단장 시뮬레이터로 영입·이탈 시 포지션 WAR 순위 변화를 계산할 수 있습니다.',
    links: [
      { label: 'FA 시장 열기', href: '/fa' },
      { label: '역대 대형 FA 아카이브', href: '/fa?tab=history' },
    ],
    followUps: ['구자욱 FA 계약 얼마야?', '아직 미계약 FA 누구 남았어?', '역대 최고액 FA Top 5'],
  },
  {
    id: 'shortcut-search',
    keywords: ['검색 어디', '선수 검색', '단축키', 'cmd+k', '찾는 법'],
    title: '통합 검색 팔레트 (`Cmd + K`) 안내',
    summary:
      '어느 화면에서든 상단 검색창을 누르거나 키보드에서 Cmd+K (Windows: Ctrl+K)를 누르면 은퇴 선수 포함 2,156명, 10개 구단, 2008–2026 전 시즌, 주요 분석 메뉴를 한 번에 검색해 이동할 수 있습니다.',
    links: [
      { label: '기록실 바로가기', href: '/records' },
      { label: '선수 비교 바로가기', href: '/compare' },
    ],
    followUps: ['2026 오스틴 딘 성적', '최정 550홈런 몇 개 남았어?', '역대 팀 WAR 1위 누구야?'],
  },
];

/** 현재 보고 있는 페이지 경로에 맞춘 문맥형 추천 질문 4개를 반환한다. */
export function getContextualSuggestions(pathname?: string): string[] {
  const path = (pathname || '/').trim();

  if (path.startsWith('/predictions')) {
    return [
      '2027 우승 확률 Top 5',
      '스토브리그 WAR 최대 상승 팀',
      '외국인 아직 미정인 팀 모아줘',
      '2027 예상 순위 계산 방식',
    ];
  }

  if (path.startsWith('/fa')) {
    return [
      '구자욱 FA 계약 얼마야?',
      '아직 미계약 FA 누구 남았어?',
      '역대 최고액 FA Top 5',
      '원태인 계약 규모 알려줘',
    ];
  }

  const teamMatch = path.match(/^\/teams\/([A-Za-z]+)/);
  if (teamMatch) {
    const code = teamMatch[1].toUpperCase() as TeamCode;
    if (TEAM_CODES.includes(code)) {
      const name = TEAM_ASSETS[code].shortName;
      return [
        `${name} 2027 주전 라인업`,
        `${name} 선발 로테이션`,
        `${name} 2027 외국인 현황`,
        `${name} 역대 베스트10`,
      ];
    }
  }

  if (path.startsWith('/records')) {
    return [
      '역대 팀 WAR 1위 누구야?',
      '최정 550홈런 몇 개 남았어?',
      '2026 타자 WAR 1위',
      '스탯티즈 WAR이랑 왜 달라?',
    ];
  }

  if (path.startsWith('/postseason')) {
    return [
      '2026 한국시리즈 우승팀은?',
      '2015–2026 우승팀 목록',
      '2025 한국시리즈 결과',
      '드림 매치는 어떻게 써?',
    ];
  }

  if (path.startsWith('/players') || path.startsWith('/compare')) {
    return [
      '원태인 구종이랑 구속 알려줘',
      '2026 오스틴 딘 성적',
      '김도영 2024 성적',
      'ERA+ · OPS+가 뭐야?',
    ];
  }

  return [
    '이 앱 어떤 기능들이 있어?',
    '2027 우승 확률 1위 팀은?',
    '외국인 아직 미정인 팀 모아줘',
    '휴대폰 앱 어떻게 설치해?',
  ];
}
