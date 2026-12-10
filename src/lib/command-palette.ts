import { FA_2027, FA_2028_CANDIDATES } from '@/lib/fa-market';
import { GOLDEN_GLOVE_RESULTS } from '@/lib/golden-glove-results';
import { POSTSEASON_BY_YEAR, POSTSEASON_YEARS } from '@/lib/postseason-2026';
import { TEAM_ASSETS, TEAM_CODES, TeamCode } from '@/lib/team-assets';
import { FIRST_SEASON } from '@/types/season';

export type GlobalCommandCategory = 'ACTION' | 'TEAM' | 'SEASON' | 'PLAYER';

export interface GlobalCommandItem {
  id: string;
  category: GlobalCommandCategory;
  categoryLabel: string;
  title: string;
  subtitle: string;
  href: string;
  badgeText?: string;
  teamCode?: TeamCode | string;
  keywords: string[];
}

export interface SearchablePlayerOption {
  playerId: string;
  name: string;
  team: string;
  teamCode: string;
  position: string;
  span?: string;
  summary?: string;
}

const STATIC_ACTIONS: GlobalCommandItem[] = [
  {
    id: 'act-golden-glove-2026',
    category: 'ACTION',
    categoryLabel: '주요 기능',
    title: '2026 골든글러브 · MVP 레이스 포메이션',
    subtitle: '8개 부문 공식 수상자 10명과 득표 결과 및 MVP Top 5',
    href: '/records?year=2026&tab=GOLDEN_GLOVE',
    badgeText: '골든글러브',
    keywords: ['골든글러브', 'mvp', '포메이션', '베스트10', '수상', '2026'],
  },
  {
    id: 'act-league-trends',
    category: 'ACTION',
    categoryLabel: '주요 기능',
    title: '2008~2026 KBO 리그 시대 변천사 (타고투저 · 공인구 · ABS)',
    subtitle: '19개년 경기당 득점·홈런·OPS·ERA·탈삼진 추이 및 4대 시대별 비교',
    href: '/records?year=2026&tab=LEAGUE_TRENDS',
    badgeText: '시대 변천사',
    keywords: ['시대', '변천사', '타고투저', '투고타저', '공인구', 'abs', '트렌드', '탈삼진'],
  },
  {
    id: 'act-all-time-records',
    category: 'ACTION',
    categoryLabel: '주요 기능',
    title: 'KBO 통산 랭킹 Top 20 & 현역 대기록(마일스톤) 카운트다운',
    subtitle: '2007~2026 타자·투수 통산 누적 순위 및 현역 200승·2500안타·500홈런 달성 전망',
    href: '/records?year=2026&tab=ALL_TIME',
    badgeText: '통산 · 대기록',
    keywords: ['통산', '랭킹', '대기록', '마일스톤', '카운트다운', '200승', '홈런', '안타', '레전드'],
  },
  {
    id: 'act-fa-market',
    category: 'ACTION',
    categoryLabel: '주요 기능',
    title: '2027 KBO FA 스토브리그 & 단장 영입 시뮬레이터',
    subtitle: '22명 승인 선수 행선지 확률 예측 및 내가 단장이라면 WAR 계산기',
    href: '/fa',
    badgeText: 'FA 시장',
    keywords: ['fa', '스토브리그', '시뮬레이터', '단장', '이적', '계약'],
  },
  {
    id: 'act-fa-history',
    category: 'ACTION',
    categoryLabel: '주요 기능',
    title: 'KBO 역대 대형 FA · 비FA 다년계약 아카이브 (2008~2026)',
    subtitle: '구자욱 308억·노시환 307억·류현진 170억 등 100억 클럽 & 실제 WAR 가성비',
    href: '/fa?tab=history',
    badgeText: '역대 FA',
    keywords: ['역대fa', '100억', '308억', '307억', '대형계약', '다년계약', '가성비', '구자욱', '노시환'],
  },
  {
    id: 'act-postseason-dream',
    category: 'ACTION',
    categoryLabel: '주요 기능',
    title: '역대 포스트시즌 대진표 & 왕조 드림 매치 시뮬레이터',
    subtitle: '2015~2026 사다리 대진표 및 연도·구단 간 가상 한국시리즈 승률 계산',
    href: '/postseason',
    badgeText: '가을야구',
    keywords: ['포스트시즌', '한국시리즈', '드림매치', '시뮬레이터', '가을야구', '우승'],
  },
  {
    id: 'act-predictions',
    category: 'ACTION',
    categoryLabel: '주요 기능',
    title: '몬테카를로 우승 확률 시뮬레이션 & 결과 복기',
    subtitle: '20,000회 시즌 시뮬레이션 및 실제 포스트시즌 우승팀 비교 복기',
    href: '/predictions',
    badgeText: '우승 확률',
    keywords: ['우승확률', '몬테카를로', '예측', '복기', '시뮬레이션'],
  },
  {
    id: 'act-compare-pitchers',
    category: 'ACTION',
    categoryLabel: '주요 기능',
    title: '투수 통산 & 구종 레퍼토리 맞대결 (곽빈 vs 고영표)',
    subtitle: '시대 보정 ERA+ 및 공식 PTS 구종 구사율·평균 구속 비교',
    href: '/compare?a=68220&b=64001',
    badgeText: '선수 비교',
    keywords: ['선수비교', '구종', '구속', '곽빈', '고영표', '맞대결', 'era+'],
  },
  {
    id: 'act-compare-hitters',
    category: 'ACTION',
    categoryLabel: '주요 기능',
    title: '타자 통산 & 시대 보정 OPS+ 맞대결 (김도영 vs 구자욱)',
    subtitle: '통산 타격 기록 및 리그 평균 대비 OPS+ 비교',
    href: '/compare?a=52605&b=62404',
    badgeText: '선수 비교',
    keywords: ['선수비교', '타자', '김도영', '구자욱', '맞대결', 'ops+'],
  },
];

/**
 * 10개 구단, 2008~2026 전 시즌 기록실/포스트시즌, 그리고 기본 내비게이션 카탈로그를 생성한다.
 */
export function buildStaticCommandCatalog(latestYear = 2026): GlobalCommandItem[] {
  const items: GlobalCommandItem[] = [...STATIC_ACTIONS];

  // 10개 구단 바로가기
  for (const code of TEAM_CODES) {
    const asset = TEAM_ASSETS[code];
    items.push({
      id: `team-${code}`,
      category: 'TEAM',
      categoryLabel: '구단 페이지',
      title: `${asset.name} (${asset.shortName}) 구단 상세 · 스토브리그 진단`,
      subtitle: '2008~2026 연도별 로스터 · 월별 성적 · 상대전적 · 포지션별 WAR 진단',
      href: `/teams/${code}`,
      badgeText: asset.shortName,
      teamCode: code,
      keywords: [
        asset.name.toLowerCase(),
        asset.shortName.toLowerCase(),
        code.toLowerCase(),
        '구단',
        '팀',
        '로스터',
      ],
    });
  }

  // 2008~2026 시즌별 기록실 & 골든글러브 & 포스트시즌 바로가기
  for (let y = latestYear; y >= FIRST_SEASON; y -= 1) {
    const ps = POSTSEASON_BY_YEAR[y];
    const champText = ps ? ` · ${TEAM_ASSETS[ps.champion].shortName} 우승` : '';

    items.push({
      id: `season-records-${y}`,
      category: 'SEASON',
      categoryLabel: '시즌 아카이브',
      title: `${y} 시즌 KBO 기록실 & 타이틀 홀더${champText}`,
      subtitle: `${y} 정규시즌 팀 순위 · 타자/투수 타이틀 홀더 · 상대전적 · 순위 변동`,
      href: `/records?year=${y}`,
      badgeText: `${y} 기록실`,
      teamCode: ps?.champion,
      keywords: [String(y), `${y}년`, `${y}시즌`, '기록실', '순위', '타이틀'],
    });

    items.push({
      id: `season-gg-${y}`,
      category: 'SEASON',
      categoryLabel: '시즌 아카이브',
      title: `${y} 시즌 골든글러브 베스트 10 & MVP 레이스`,
      subtitle: GOLDEN_GLOVE_RESULTS[y]
        ? `${y} 시즌 골든글러브 공식 수상 명단 및 MVP Top 5`
        : `${y} 시즌 포지션별 골든글러브 수상 유력 라인업 및 MVP Top 5`,
      href: `/records?year=${y}&tab=GOLDEN_GLOVE`,
      badgeText: `${y} 골든글러브`,
      teamCode: ps?.champion,
      keywords: [String(y), `${y}년`, '골든글러브', 'mvp', '포메이션'],
    });

    if (POSTSEASON_YEARS.includes(y as (typeof POSTSEASON_YEARS)[number])) {
      items.push({
        id: `season-ps-${y}`,
        category: 'SEASON',
        categoryLabel: '시즌 아카이브',
        title: `${y} KBO 포스트시즌 사다리 대진표 (${TEAM_ASSETS[ps.champion].name} 우승)`,
        subtitle: ps.headline,
        href: `/postseason?year=${y}`,
        badgeText: `${y} 가을야구`,
        teamCode: ps.champion,
        keywords: [
          String(y),
          `${y}년`,
          '포스트시즌',
          '한국시리즈',
          '대진표',
          TEAM_ASSETS[ps.champion].shortName.toLowerCase(),
        ],
      });
    }
  }

  return items;
}

/**
 * 네트워크 요청 전에도 주요 스타 선수 및 FA 56명을 즉시 검색할 수 있도록 기본 선수 시드를 제공한다.
 */
export function buildSeedPlayers(): SearchablePlayerOption[] {
  const map = new Map<string, SearchablePlayerOption>();

  const starSeeds: SearchablePlayerOption[] = [
    { playerId: '53123', name: '오스틴', team: 'LG 트윈스', teamCode: 'LG', position: '1루수', summary: '2026 41홈런 127타점 · WAR 8.72 (1위)' },
    { playerId: '66606', name: '최원준', team: 'KT 위즈', teamCode: 'KT', position: '외야수', summary: '2026 타율 .356 208안타 · WAR 7.66' },
    { playerId: '52605', name: '김도영', team: 'KIA 타이거즈', teamCode: 'KIA', position: '3루수', summary: '2026 45홈런(홈런왕) 118타점 · WAR 7.20' },
    { playerId: '56034', name: '힐리어드', team: 'KT 위즈', teamCode: 'KT', position: '외야수', summary: '2026 44홈런 139타점(타점왕) · WAR 6.60' },
    { playerId: '54529', name: '레이예스', team: '롯데 자이언츠', teamCode: 'LOTTE', position: '외야수', summary: '2026 타율 .363 211안타(최다안타 1위) · WAR 5.89' },
    { playerId: '54400', name: '디아즈', team: '삼성 라이온즈', teamCode: 'SAMSUNG', position: '1루수', summary: '2026 타율 .305 26홈런 129타점 · WAR 4.17' },
    { playerId: '68050', name: '강백호', team: '한화 이글스', teamCode: 'HANWHA', position: '지명타자', summary: '2026 34홈런 118타점 · 지명타자 WAR 3.47' },
    { playerId: '72443', name: '최형우', team: '삼성 라이온즈', teamCode: 'SAMSUNG', position: '지명타자', summary: '2026 타율 .301 18홈런 106타점 · WAR 3.12' },
    { playerId: '69737', name: '노시환', team: '한화 이글스', teamCode: 'HANWHA', position: '3루수', summary: '2026 29홈런 96타점 · WAR 3.81' },
    { playerId: '52764', name: '허인서', team: '한화 이글스', teamCode: 'HANWHA', position: '포수', summary: '2026 타율 .283 20홈런 79타점 · WAR 3.28' },
    { playerId: '68220', name: '곽빈', team: '두산 베어스', teamCode: 'DOOSAN', position: '투수', summary: '2026 ERA 2.24(1위) 197K(1위) · WAR 6.16' },
    { playerId: '64001', name: '고영표', team: 'KT 위즈', teamCode: 'KT', position: '투수', summary: '2026 15승(공동 1위) ERA 3.28 183K · WAR 5.22' },
    { playerId: '55633', name: '올러', team: 'KIA 타이거즈', teamCode: 'KIA', position: '투수', summary: '2026 11승 ERA 3.13 180K · WAR 4.80' },
    { playerId: '54640', name: '네일', team: 'KIA 타이거즈', teamCode: 'KIA', position: '투수', summary: '2026 13승 ERA 3.49 156K · WAR 4.68' },
    { playerId: '77637', name: '양현종', team: 'KIA 타이거즈', teamCode: 'KIA', position: '투수', summary: '2026 12승 6패 · 통산 19시즌 레전드' },
    { playerId: '76715', name: '류현진', team: '한화 이글스', teamCode: 'HANWHA', position: '투수', summary: '한화 에이스 · 공식 PTS 구종 스카우팅 제공' },
  ];

  for (const s of starSeeds) {
    map.set(s.playerId, s);
  }

  for (const p of [...FA_2027, ...FA_2028_CANDIDATES]) {
    if (!p.stats?.playerId || map.has(p.stats.playerId)) continue;
    map.set(p.stats.playerId, {
      playerId: p.stats.playerId,
      name: p.name,
      team: TEAM_ASSETS[p.team].name,
      teamCode: p.team,
      position: p.stats.role,
      summary: p.stats.summaryLine,
    });
  }

  return [...map.values()];
}

export function playerToCommandItem(player: SearchablePlayerOption): GlobalCommandItem {
  return {
    id: `player-${player.playerId}`,
    category: 'PLAYER',
    categoryLabel: '선수 프로필',
    title: `${player.name} (${player.team} · ${player.position})`,
    subtitle:
      player.summary ||
      (player.span
        ? `활동 시즌 ${player.span} · 통산 에이징 커브 & 백분위 리포트`
        : '통산 커리어 · 에이징 커브 · 리그 상위 % 백분위 리포트'),
    href: `/players/${player.playerId}`,
    badgeText: player.position,
    teamCode: player.teamCode,
    keywords: [
      player.name.toLowerCase(),
      player.team.toLowerCase(),
      player.position.toLowerCase(),
      player.teamCode.toLowerCase(),
    ],
  };
}

/**
 * 검색어(query)로 정적 카탈로그(기능·구단·시즌)와 선수 목록을 통합 필터링·정렬한다.
 * 검색어가 비어 있으면 주요 기능 + 주요 스타 선수 + 주요 구단/시즌 추천 목록을 반환한다.
 */
export function filterGlobalCommands(
  query: string,
  catalog: GlobalCommandItem[],
  players: SearchablePlayerOption[],
  limit = 16,
): GlobalCommandItem[] {
  const q = query.trim().toLowerCase();
  const playerItems = players.map(playerToCommandItem);

  if (!q) {
    return [
      ...catalog.filter((c) => c.category === 'ACTION').slice(0, 5),
      ...playerItems.slice(0, 6),
      ...catalog.filter((c) => c.category === 'TEAM').slice(0, 5),
    ].slice(0, limit);
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  const all = [...playerItems, ...catalog];

  const scored: Array<{ item: GlobalCommandItem; score: number }> = [];

  for (const item of all) {
    const hay = `${item.title} ${item.subtitle} ${item.keywords.join(' ')}`.toLowerCase();
    const matchesAll = tokens.every((tok) => hay.includes(tok));
    if (!matchesAll) continue;

    let score = 10;
    const titleLower = item.title.toLowerCase();
    if (titleLower.startsWith(q)) score += 50;
    else if (titleLower.includes(q)) score += 30;
    if (item.keywords.some((k) => k === q)) score += 45;
    if (item.category === 'PLAYER' && item.keywords[0]?.startsWith(q)) score += 25;
    if (item.category === 'TEAM' && item.keywords.some((k) => k.includes(q))) score += 20;

    scored.push({ item, score });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.item);
}
