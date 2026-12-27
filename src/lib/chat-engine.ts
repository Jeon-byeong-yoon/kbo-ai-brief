import {
  getAllTimeRecordsSnapshot,
  getSeasonSnapshot,
  getTeamHistorySnapshot,
  SNAPSHOT_MAX_YEAR,
} from '@/lib/snapshots';
import {
  buildSeason2027Preview,
  FOREIGN_ROSTERS_2027,
  type ForeignPlayerSlot2027,
  type Season2027PreviewReport,
} from '@/lib/season-2027-preview';
import { FA_2027, FA_2028_CANDIDATES, FA_AS_OF } from '@/lib/fa-market';
import { CUMULATIVE_MONEY_LEADERS, HISTORICAL_MEGA_CONTRACTS } from '@/lib/fa-history';
import { buildAllTeamSeasonWars, buildTeamWarReport } from '@/lib/team-war';
import { buildTeamDepthChart2027 } from '@/lib/team-depth-chart';
import { getPitcherScoutingReport } from '@/lib/pitcher-repertoire';
import { getPostseasonYear, POSTSEASON_BY_YEAR, POSTSEASON_YEARS } from '@/lib/postseason-2026';
import { findTeam, TEAM_ASSETS, TEAM_CODES, type TeamCode } from '@/lib/team-assets';
import { CHAT_FAQ_ENTRIES, getContextualSuggestions, type ChatLink } from '@/lib/chat-faq';

export type ChatIntent =
  | 'APP_FAQ'
  | 'FOREIGN_ROSTER_2027'
  | 'TEAM_DEPTH_CHART'
  | 'SEASON_2027_PREVIEW'
  | 'FA_MARKET'
  | 'FA_HISTORY'
  | 'TEAM_WAR_RANKING'
  | 'TEAM_BEST10'
  | 'PLAYER_PITCH_MIX'
  | 'ALL_TIME_MILESTONE'
  | 'POSTSEASON_HISTORY'
  | 'TEAM_SEASON'
  | 'PLAYER_SEASON'
  | 'FALLBACK_HELP';

export type ChatTone = 'default' | 'accent' | 'win' | 'lose' | 'amber';

export interface ChatMetric {
  label: string;
  value: string;
  tone?: ChatTone;
}

export interface ChatTableRow {
  label: string;
  sublabel?: string;
  value: string;
  badge?: string;
  badgeTone?: ChatTone;
}

export interface ChatAnswer {
  intent: ChatIntent;
  categoryLabel: string;
  title: string;
  summary: string;
  metrics?: ChatMetric[];
  rows?: ChatTableRow[];
  footnote?: string;
  links: ChatLink[];
  followUps: string[];
}

const TEAM_ALIASES: Array<[TeamCode, readonly string[]]> = [
  ['LG', ['lg', '엘지', '트윈스']],
  ['DOOSAN', ['두산', '베어스', 'doosan']],
  ['KT', ['kt', '케이티', '위즈']],
  ['SSG', ['ssg', '쓱', '랜더스', 'sk', '와이번스']],
  ['NC', ['nc', '엔씨', '다이노스']],
  ['KIWOOM', ['키움', '넥센', '히어로즈', 'kiwoom']],
  ['HANWHA', ['한화', '이글스', 'hanwha']],
  ['LOTTE', ['롯데', '자이언츠', 'lotte']],
  ['SAMSUNG', ['삼성', '라이온즈', 'samsung']],
  ['KIA', ['kia', '기아', '타이거즈']],
];

let cachedPreview2027: Season2027PreviewReport | null = null;

function getPreview2027(
  foreignRosters?: Record<TeamCode, ForeignPlayerSlot2027[]>,
  asOf?: string,
): Season2027PreviewReport {
  if (foreignRosters) {
    return buildSeason2027Preview({
      iterations: 6000,
      unsignedMode: 'retain',
      foreignRosters,
      asOf,
    });
  }
  if (!cachedPreview2027) {
    cachedPreview2027 = buildSeason2027Preview({ iterations: 10000, unsignedMode: 'retain' });
  }
  return cachedPreview2027;
}

function normalizeText(input: string): string {
  return input.trim().toLowerCase().replace(/\s+/g, ' ');
}

function extractTeamCode(text: string): TeamCode | null {
  const norm = normalizeText(text);
  for (const [code, aliases] of TEAM_ALIASES) {
    for (const alias of aliases) {
      if (alias.length <= 2 && /^[a-z]+$/.test(alias)) {
        const re = new RegExp(`(^|[^a-z])${alias}([^a-z]|$)`, 'i');
        if (re.test(norm)) return code;
      } else if (norm.includes(alias)) {
        return code;
      }
    }
  }
  return null;
}

function extractYear(text: string): number | null {
  const full = text.match(/(200[8-9]|201[0-9]|202[0-7])/);
  if (full) return Number(full[1]);

  const short = text.match(/(?:^|[^0-9])(0[8-9]|1[0-9]|2[0-7])(?:년|시즌)/);
  if (short) return 2000 + Number(short[1]);

  if (/내년|다음\s*시즌/.test(text)) return 2027;
  if (/올해|올\s*시즌|이번\s*시즌/.test(text)) return SNAPSHOT_MAX_YEAR;
  if (/작년|지난\s*시즌/.test(text)) return SNAPSHOT_MAX_YEAR - 1;
  return null;
}

function hasAny(norm: string, keywords: readonly string[]): boolean {
  return keywords.some((k) => norm.includes(k));
}

function signed(n: number): string {
  return n > 0 ? `+${n.toFixed(2)}` : n < 0 ? n.toFixed(2) : '0.00';
}

/** 질문 문장에서 알려진 KBO 선수 이름(2026 스냅샷·FA·역대계약·외인·통산마일스톤)을 찾는다. */
function findMentionedPlayerName(rawText: string, yearHint?: number | null): string | null {
  const compact = rawText.replace(/\s+/g, '');
  const candidates = new Set<string>();

  const targetYears = [yearHint ?? SNAPSHOT_MAX_YEAR, SNAPSHOT_MAX_YEAR, 2025, 2024];
  for (const y of targetYears) {
    if (y < 2008 || y > SNAPSHOT_MAX_YEAR) continue;
    const snap = getSeasonSnapshot(y);
    if (!snap) continue;
    for (const h of snap.hitters) candidates.add(h.name);
    for (const p of snap.pitchers) candidates.add(p.name);
  }
  for (const f of FA_2027) candidates.add(f.name);
  for (const c of FA_2028_CANDIDATES) candidates.add(c.name);
  for (const h of HISTORICAL_MEGA_CONTRACTS) candidates.add(h.name);
  for (const code of TEAM_CODES) {
    for (const slot of FOREIGN_ROSTERS_2027[code]) {
      if (slot.status !== '아직 미정') candidates.add(slot.name);
    }
  }
  const allTime = getAllTimeRecordsSnapshot();
  if (allTime) {
    for (const m of allTime.milestones) candidates.add(m.name);
    for (const lb of allTime.leaderboards) {
      for (const l of lb.leaders) candidates.add(l.name);
    }
  }

  // 긴 이름 우선 매칭 (예: "오스틴 딘" -> "오스틴")
  const sorted = [...candidates].filter((n) => n.length >= 2).sort((a, b) => b.length - a.length);
  for (const name of sorted) {
    const nameCompact = name.replace(/\s+/g, '');
    if (compact.includes(nameCompact)) return name;
  }

  // 외국인 선수 성/이름 약칭 매칭 (예: "오스틴" -> "오스틴 딘", "네일" -> "제임스 네일")
  for (const name of sorted) {
    if (!name.includes(' ')) continue;
    const parts = name.split(' ').filter((p) => p.length >= 2);
    for (const part of parts) {
      if (compact.includes(part)) return name;
    }
  }

  return null;
}

function handleFaq(norm: string): ChatAnswer | null {
  for (const entry of CHAT_FAQ_ENTRIES) {
    if (hasAny(norm, entry.keywords)) {
      return {
        intent: 'APP_FAQ',
        categoryLabel: '앱 사용 안내 · FAQ',
        title: entry.title,
        summary: entry.summary,
        rows: entry.rows,
        links: entry.links,
        followUps: entry.followUps,
      };
    }
  }
  return null;
}

function handleForeignRoster(
  norm: string,
  teamCode: TeamCode | null,
  liveForeign?: { rosters: Record<TeamCode, ForeignPlayerSlot2027[]>; asOf?: string },
): ChatAnswer {
  const preview = getPreview2027(liveForeign?.rosters, liveForeign?.asOf);

  // "아직 미정" 슬롯 모아보기
  if (hasAny(norm, ['미정', '미확정', '안한', '안 한', '남은 자리', '빈 자리', '협상'])) {
    const pendingRows: ChatTableRow[] = [];
    for (const t of preview.teams) {
      for (const slot of t.foreignRoster) {
        if (slot.status === '아직 미정') {
          pendingRows.push({
            label: `${t.shortName} · ${slot.slotLabel}`,
            sublabel: slot.note,
            value: '아직 미정',
            badge: `${t.foreignSignedCount}/4 확정`,
            badgeTone: 'amber',
          });
        }
      }
    }

    const pendingTeamCount = new Set(
      preview.teams
        .filter((t) => t.foreignRoster.some((s) => s.status === '아직 미정'))
        .map((t) => t.teamCode),
    ).size;

    return {
      intent: 'FOREIGN_ROSTER_2027',
      categoryLabel: `2027 외인 3+1 · ${preview.asOf} 기준`,
      title: `2027 외국인 아직 미정 슬롯 (${pendingRows.length}자리)`,
      summary: `전체 40자리 중 ${preview.summary.totalForeignConfirmed}명이 확정되었고, ${pendingTeamCount}개 구단 총 ${pendingRows.length}자리가 아직 미정입니다. 아시아쿼터는 10개 구단 전원 투수로 확정되었습니다.`,
      metrics: [
        { label: '확정 현황', value: `${preview.summary.totalForeignConfirmed} / 40명`, tone: 'accent' },
        { label: '미정 자리', value: `${pendingRows.length}자리`, tone: 'amber' },
        { label: '아시아쿼터', value: '10 / 10 확정', tone: 'win' },
      ],
      rows: pendingRows,
      links: [{ label: '2027 외인 3+1 전체 보드 →', href: '/predictions' }],
      followUps: ['두산 외국인 현황', 'KT 외국인 현황', '한화 외국인 현황'],
    };
  }

  // 아시아쿼터 전체 현황
  if (hasAny(norm, ['아시아쿼터', '아쿼']) && !teamCode) {
    const rows: ChatTableRow[] = preview.teams.map((t) => {
      const aq = t.foreignRoster.find((s) => s.category === 'ASIAN_QUOTA')!;
      return {
        label: `${t.shortName} · ${aq.name}`,
        sublabel: `${aq.nationality ?? ''} · ${aq.note}`,
        value: aq.contractText,
        badge: aq.status,
        badgeTone: aq.status === '신규 영입' ? 'win' : 'accent',
      };
    });

    return {
      intent: 'FOREIGN_ROSTER_2027',
      categoryLabel: `2027 아시아쿼터 · ${preview.asOf} 기준`,
      title: '2027 10개 구단 아시아쿼터 현황 (10/10 전원 투수)',
      summary:
        '2027 시즌 아시아쿼터는 10개 구단 모두 투수를 선택해 전원 계약이 완료되었습니다. 최고액은 한화 왕옌청(30만 달러)입니다.',
      rows,
      links: [{ label: '구단별 3+1 로스터 보기 →', href: '/predictions' }],
      followUps: ['외국인 아직 미정인 팀 모아줘', '2027 우승 확률 Top 5', '두산 외국인 현황'],
    };
  }

  // 특정 구단 외국인 3+1
  if (teamCode) {
    const team = preview.teams.find((t) => t.teamCode === teamCode)!;
    const rows: ChatTableRow[] = team.foreignRoster.map((slot) => ({
      label: `${slot.slotLabel} · ${slot.name}`,
      sublabel: slot.note,
      value: slot.contractText,
      badge: slot.status,
      badgeTone:
        slot.status === '아직 미정' ? 'amber' : slot.status === '신규 영입' ? 'win' : 'accent',
    }));

    return {
      intent: 'FOREIGN_ROSTER_2027',
      categoryLabel: `2027 외인 3+1 · ${preview.asOf} 기준`,
      title: `${team.teamName} 2027 외국인(3) + 아시아쿼터(1)`,
      summary: `${team.shortName}은(는) 4자리 중 ${team.foreignSignedCount}자리가 확정되었습니다.${
        team.foreignSignedCount < 4
          ? ` 나머지 ${4 - team.foreignSignedCount}자리는 아직 미정 상태입니다.`
          : ' 외국인 3명과 아시아쿼터 1명 구성을 모두 마쳤습니다.'
      }`,
      metrics: [
        {
          label: '확정 현황',
          value: `${team.foreignSignedCount} / 4명`,
          tone: team.foreignSignedCount === 4 ? 'win' : 'amber',
        },
        { label: '2027 예상 순위', value: `${team.projectedRank}위`, tone: 'accent' },
      ],
      rows,
      links: [
        { label: '2027 프리뷰 전체 보기 →', href: '/predictions' },
        { label: `${team.shortName} 구단 상세 →`, href: `/teams/${team.teamCode}` },
      ],
      followUps: ['외국인 아직 미정인 팀 모아줘', `${team.shortName} 2027 예상 순위`, '아시아쿼터 현황'],
    };
  }

  // 전체 10개 구단 확정 현황 요약
  const completedCount = preview.teams.filter((t) => t.foreignSignedCount === 4).length;
  return {
    intent: 'FOREIGN_ROSTER_2027',
    categoryLabel: `2027 외인 3+1 · ${preview.asOf} 기준`,
    title: '2027 10개 구단 외국인(3) + 아시아쿼터(1) 확정 현황',
    summary: `총 40자리 중 ${preview.summary.totalForeignConfirmed}명이 확정되었고, ${completedCount}개 구단이 4/4 완료, ${
      10 - completedCount
    }개 구단이 잔여 자리를 조율 중입니다.`,
    rows: preview.teams.map((t) => ({
      label: t.shortName,
      sublabel: t.foreignRoster.map((s) => s.name).join(' · '),
      value: `${t.foreignSignedCount}/4`,
      badge: t.foreignSignedCount === 4 ? '완료' : '미정 포함',
      badgeTone: t.foreignSignedCount === 4 ? 'win' : 'amber',
    })),
    links: [{ label: '구단별 상세 로스터 보기 →', href: '/predictions' }],
    followUps: ['외국인 아직 미정인 팀 모아줘', '아시아쿼터 현황', '2027 우승 확률 Top 5'],
  };
}

function handleTeamDepthChart(
  norm: string,
  teamCode: TeamCode | null,
  liveForeign?: { rosters: Record<TeamCode, ForeignPlayerSlot2027[]>; asOf?: string },
): ChatAnswer {
  const code = teamCode ?? 'LG';
  const chart = buildTeamDepthChart2027(code, liveForeign?.rosters[code], liveForeign?.asOf);

  // 투수 로테이션 / 불펜 질문
  if (hasAny(norm, ['선발', '로테이션', '불펜', '마무리', '투수진'])) {
    const rows: ChatTableRow[] = [
      ...chart.rotation.map((p) => ({
        label: `${p.roleBadge} · ${p.name}`,
        sublabel: p.statSummary,
        value: p.war2026 !== null ? `WAR ${p.war2026.toFixed(2)}` : p.note ?? '신규',
        badge: p.tags[0],
        badgeTone: p.isPendingSlot
          ? ('amber' as const)
          : p.tags.some((t) => t.includes('NEW'))
            ? ('win' as const)
            : ('accent' as const),
      })),
      ...(chart.closer
        ? [
            {
              label: `${chart.closer.roleBadge} · ${chart.closer.name}`,
              sublabel: chart.closer.statSummary,
              value:
                chart.closer.war2026 !== null ? `WAR ${chart.closer.war2026.toFixed(2)}` : '-',
              badge: '마무리',
              badgeTone: 'accent' as const,
            },
          ]
        : []),
    ];

    return {
      intent: 'TEAM_DEPTH_CHART',
      categoryLabel: `2027 뎁스 차트 · ${chart.asOf} 기준`,
      title: `${chart.teamName} 2027 예상 선발 로테이션 & 마무리`,
      summary: `선발 ${chart.rotation.length}명(후보 ${chart.rotationBackups.length}명)과 마무리 ${
        chart.closer?.name ?? '-'
      } 중심 불펜 ${chart.summary.bullpenCount}명 구성입니다.`,
      rows,
      links: [
        { label: `${chart.shortName} 전체 주전·후보 뎁스 보기 →`, href: `/teams/${code}#depth-chart` },
      ],
      followUps: [
        `${chart.shortName} 2027 주전 라인업`,
        `${chart.shortName} 2027 외국인 현황`,
        `${chart.shortName} 2027 예상 순위`,
      ],
    };
  }

  // 기본: 야수 9포지션 예상 주전 + 1순위 후보
  const rows: ChatTableRow[] = chart.hitters.map((g) => {
    const starterNames = g.starters.map((s) => s.name).join(' · ');
    const backupNames =
      g.backups.length > 0
        ? `후보: ${g.backups.slice(0, 2).map((b) => b.name).join(', ')}`
        : '후보 없음';
    const topTag = g.starters.flatMap((s) => s.tags)[0];
    return {
      label: `${g.positionKey} · ${starterNames}`,
      sublabel: backupNames,
      value:
        g.starters[0]?.war2026 !== null && g.starters[0]?.war2026 !== undefined
          ? `WAR ${g.starters[0].war2026.toFixed(2)}`
          : g.starters[0]?.isPendingSlot
            ? '미정'
            : '신규',
      badge: topTag,
      badgeTone:
        topTag === '아직 미정' || topTag === '미계약 FA'
          ? 'amber'
          : topTag?.includes('NEW')
            ? 'win'
            : 'accent',
    };
  });

  return {
    intent: 'TEAM_DEPTH_CHART',
    categoryLabel: `2027 Depth Chart · ${chart.asOf} 기준`,
    title: `${chart.teamName} 2027 예상 주전 라인업 & 주전급 후보`,
    summary: `2026 공식 기록·확정 스토브리그 이적·외인(3+1)을 반영한 ${chart.shortName}의 야수 주전 ${chart.summary.starterHittersCount}명 및 백업 후보 ${chart.summary.backupHittersCount}명 구성입니다.`,
    metrics: [
      { label: '야수 주전/후보', value: `${chart.summary.starterHittersCount} / ${chart.summary.backupHittersCount}명`, tone: 'accent' },
      { label: '선발 / 불펜', value: `${chart.summary.rotationCount}선발 · ${chart.summary.bullpenCount}불펜` },
      { label: 'NEW 영입', value: `${chart.summary.newAcquisitionsCount}명`, tone: 'win' },
      {
        label: '미정 외인',
        value: `${chart.summary.pendingForeignCount}자리`,
        tone: chart.summary.pendingForeignCount > 0 ? 'amber' : 'default',
      },
    ],
    rows,
    links: [
      { label: `${chart.shortName} 전체 뎁스 차트 열기 →`, href: `/teams/${code}#depth-chart` },
      { label: '2027 시즌 프리뷰 →', href: '/predictions' },
    ],
    followUps: [
      `${chart.shortName} 선발 로테이션`,
      `${chart.shortName} 2027 외국인 현황`,
      `${chart.shortName} 2027 예상 순위`,
    ],
  };
}

function handleSeason2027Preview(norm: string, teamCode: TeamCode | null): ChatAnswer {
  const preview = getPreview2027();

  if (teamCode) {
    const t = preview.teams.find((x) => x.teamCode === teamCode)!;
    const moveRows: ChatTableRow[] = [
      ...t.inMoves.map((m) => ({
        label: `IN · ${m.name} (${m.role})`,
        sublabel: `${TEAM_ASSETS[m.fromTeam].shortName}→ · ${m.moveType} · ${m.note}`,
        value: `${signed(m.war2026)} WAR`,
        badge: '영입',
        badgeTone: 'win' as const,
      })),
      ...t.outMoves.map((m) => ({
        label: `OUT · ${m.name} (${m.role})`,
        sublabel: `→${TEAM_ASSETS[m.toTeam].shortName} · ${m.moveType} · ${m.note}`,
        value: `${signed(-m.war2026)} WAR`,
        badge: '이탈',
        badgeTone: 'lose' as const,
      })),
    ];

    return {
      intent: 'SEASON_2027_PREVIEW',
      categoryLabel: '2027 시즌 프리뷰',
      title: `${t.teamName} 2027 예상 순위 · 전력 변동`,
      summary: `2026 공식 팀 WAR ${t.totalWar2026.toFixed(2)}에서 스토브리그 변동 ${signed(
        t.deltaTotalWar,
      )}가 반영되어 2027 예상 WAR ${t.projectedTotalWar.toFixed(2)}, 예상 ${t.projectedRank}위(26년 ${
        t.rank2026
      }위)로 예측됩니다.`,
      metrics: [
        { label: '예상 순위', value: `${t.projectedRank}위`, tone: 'accent' },
        {
          label: '이적 ΔWAR',
          value: signed(t.deltaTotalWar),
          tone: t.deltaTotalWar > 0 ? 'win' : t.deltaTotalWar < 0 ? 'lose' : 'default',
        },
        { label: '우승 확률', value: `${t.championshipOdds.toFixed(1)}%`, tone: 'accent' },
        { label: 'PS 진출', value: `${t.playoffOdds.toFixed(1)}%` },
      ],
      rows:
        moveRows.length > 0
          ? moveRows
          : [{ label: '국내 스토브리그 이동', sublabel: '확정된 외부 영입·이탈 없음', value: '0.00 WAR' }],
      links: [
        { label: '2027 프리뷰 전체 보기 →', href: '/predictions' },
        { label: `${t.shortName} 구단 분석 →`, href: `/teams/${t.teamCode}` },
      ],
      followUps: [`${t.shortName} 2027 외국인 현황`, '2027 우승 확률 Top 5', '스토브리그 WAR 최대 상승 팀'],
    };
  }

  if (hasAny(norm, ['최대 상승', '최대 유출', '승자', '패자', '가장 많이 오른', '가장 많이 빠진', '이적 변동'])) {
    const win = preview.summary.biggestWinner;
    const lose = preview.summary.biggestLoser;
    const sortedByDelta = [...preview.teams].sort((a, b) => b.deltaTotalWar - a.deltaTotalWar);
    return {
      intent: 'SEASON_2027_PREVIEW',
      categoryLabel: '2027 스토브리그 WAR 증감',
      title: `최대 상승 ${win.shortName} (${signed(win.deltaTotalWar)}) · 최대 유출 ${lose.shortName} (${signed(lose.deltaTotalWar)})`,
      summary: `구자욱(8년 308억)을 영입한 ${win.shortName}가 +${win.deltaTotalWar.toFixed(
        2,
      )} WAR로 가장 크게 올랐고, ${lose.shortName}는 ${lose.deltaTotalWar.toFixed(2)} WAR로 가장 큰 유출이 발생했습니다.`,
      rows: sortedByDelta.slice(0, 6).map((t) => ({
        label: `${t.shortName} (예상 ${t.projectedRank}위)`,
        sublabel: `26 WAR ${t.totalWar2026.toFixed(2)} → 27 예상 ${t.projectedTotalWar.toFixed(2)}`,
        value: `${signed(t.deltaTotalWar)} WAR`,
        badge: t.deltaTotalWar > 0 ? '상승' : t.deltaTotalWar < 0 ? '유출' : '보합',
        badgeTone: t.deltaTotalWar > 0 ? 'win' : t.deltaTotalWar < 0 ? 'lose' : 'default',
      })),
      links: [{ label: '2027 예상 순위표 보기 →', href: '/predictions' }],
      followUps: ['SSG 2027 예상 순위', '삼성 2027 예상 순위', '2027 우승 확률 Top 5'],
    };
  }

  const top = preview.summary.favoriteTeam;
  return {
    intent: 'SEASON_2027_PREVIEW',
    categoryLabel: `2027 시즌 프리뷰 · ${preview.asOf} 기준`,
    title: `2027 예상 우승 1순위: ${top.teamName} (${top.championshipOdds.toFixed(1)}%)`,
    summary: `2026 공식 WAR과 국내 스토브리그 ${preview.totalMovesReflected}건의 IN/OUT을 반영해 144경기·5강 포스트시즌을 시뮬레이션한 결과, ${top.shortName}(예상 WAR ${top.projectedTotalWar.toFixed(
      2,
    )})가 1위로 꼽혔습니다.`,
    metrics: [
      { label: '예상 1위', value: `${top.shortName} ${top.championshipOdds.toFixed(1)}%`, tone: 'accent' },
      { label: '최대 상승', value: `${preview.summary.biggestWinner.shortName} ${signed(preview.summary.biggestWinner.deltaTotalWar)}`, tone: 'win' },
      { label: '최대 유출', value: `${preview.summary.biggestLoser.shortName} ${signed(preview.summary.biggestLoser.deltaTotalWar)}`, tone: 'lose' },
    ],
    rows: preview.teams.slice(0, 5).map((t) => ({
      label: `${t.projectedRank}위 · ${t.shortName}`,
      sublabel: `예상 ${t.projectedWins.toFixed(1)}승 · WAR ${t.projectedTotalWar.toFixed(2)} (${signed(t.deltaTotalWar)})`,
      value: `우승 ${t.championshipOdds.toFixed(1)}%`,
      badge: `PS ${t.playoffOdds.toFixed(0)}%`,
      badgeTone: 'accent',
    })),
    footnote: '신규 외국인·신인·군 제대 변수는 임의 WAR을 부여하지 않았으며, /predictions에서 미계약 FA 이탈 시나리오도 비교할 수 있습니다.',
    links: [{ label: '2027 전체 10구단 예측 보기 →', href: '/predictions' }],
    followUps: ['스토브리그 WAR 최대 상승 팀', '외국인 아직 미정인 팀 모아줘', '2027 예상 순위 계산 방식'],
  };
}

function handleFaHistory(norm: string): ChatAnswer {
  if (hasAny(norm, ['누적', '총액 합계', '평생', '역대 누적'])) {
    return {
      intent: 'FA_HISTORY',
      categoryLabel: '역대 대형 FA · 다년계약',
      title: 'KBO 역대 FA · 다년계약 누적 총액 Top 5',
      summary: '2008–2026 역대 FA 및 비FA 다년계약 누적 총액 기준 최상위 5명입니다.',
      rows: CUMULATIVE_MONEY_LEADERS.slice(0, 5).map((l, idx) => ({
        label: `${idx + 1}위 · ${l.name}`,
        sublabel: l.breakdown,
        value: `${l.totalEok}억`,
        badge: TEAM_ASSETS[l.latestTeam].shortName,
      })),
      links: [{ label: '역대 대형 FA 아카이브 →', href: '/fa?tab=history' }],
      followUps: ['역대 최고액 FA Top 5', '구자욱 FA 계약 얼마야?', '원태인 계약 규모 알려줘'],
    };
  }

  if (hasAny(norm, ['연평균', 'aav'])) {
    const byAav = [...HISTORICAL_MEGA_CONTRACTS].sort(
      (a, b) => b.totalEok / b.totalYears - a.totalEok / a.totalYears,
    );
    return {
      intent: 'FA_HISTORY',
      categoryLabel: '역대 대형 FA · 연평균(AAV)',
      title: 'KBO 역대 FA · 다년계약 연평균(AAV) Top 5',
      summary: `역대 최고 연평균 기록은 ${byAav[0].name}(${byAav[0].yearsLabel} ${byAav[0].totalEok}억 · 연평균 ${(
        byAav[0].totalEok / byAav[0].totalYears
      ).toFixed(1)}억)입니다.`,
      rows: byAav.slice(0, 5).map((c, idx) => ({
        label: `${idx + 1}위 · ${c.name} (${TEAM_ASSETS[c.toTeam].shortName})`,
        sublabel: `${c.signedDate} · ${c.yearsLabel} 총액 ${c.totalEok}억`,
        value: `연 ${(c.totalEok / c.totalYears).toFixed(1)}억`,
        badge: c.contractType,
        badgeTone: 'accent',
      })),
      links: [{ label: '역대 대형 FA 아카이브 →', href: '/fa?tab=history' }],
      followUps: ['역대 최고액 FA Top 5', 'FA 누적 총액 1위', '아직 미계약 FA 누구 남았어?'],
    };
  }

  const byTotal = [...HISTORICAL_MEGA_CONTRACTS].sort((a, b) => b.totalEok - a.totalEok);
  const club100 = HISTORICAL_MEGA_CONTRACTS.filter((c) => c.totalEok >= 100).length;
  return {
    intent: 'FA_HISTORY',
    categoryLabel: '역대 대형 FA · 다년계약 (2008–2026)',
    title: `KBO 역대 단일 계약 최고액 Top 5 (100억 클럽 ${club100}건)`,
    summary: `역대 1위는 ${byTotal[0].name}(${TEAM_ASSETS[byTotal[0].toTeam].shortName}, ${byTotal[0].yearsLabel} ${byTotal[0].totalEok}억), 2위는 ${byTotal[1].name}(${byTotal[1].yearsLabel} ${byTotal[1].totalEok}억)입니다.`,
    rows: byTotal.slice(0, 5).map((c, idx) => ({
      label: `${idx + 1}위 · ${c.name} (${TEAM_ASSETS[c.toTeam].shortName})`,
      sublabel: `${c.signedDate} · ${c.yearsLabel} · ${c.moveType}`,
      value: `${c.totalEok}억`,
      badge: c.contractType,
      badgeTone: idx === 0 ? 'accent' : 'default',
    })),
    links: [{ label: '34건 전체 & WAR 가성비 보기 →', href: '/fa?tab=history' }],
    followUps: ['연평균 최고액 누구야?', 'FA 누적 총액 1위', '아직 미계약 FA 누구 남았어?'],
  };
}

function handleFaMarket(norm: string, playerName: string | null): ChatAnswer {
  if (playerName) {
    const fa = FA_2027.find((f) => f.name === playerName);
    if (fa) {
      const c = fa.contract;
      const moveLabel = c ? (c.team === fa.team ? '잔류' : '이적') : null;
      return {
        intent: 'FA_MARKET',
        categoryLabel: `2027 FA 시장 · ${FA_AS_OF} 기준`,
        title: `${fa.name} (${TEAM_ASSETS[fa.team].shortName} · ${fa.stats.role} · ${fa.grade}등급)`,
        summary: c
          ? `${TEAM_ASSETS[c.team].name}와 ${c.years} 총액 ${c.maxEok}억에 ${moveLabel} 확정되었습니다.`
          : `현재 원소속 ${TEAM_ASSETS[fa.team].name} 출신 미계약 FA 상태입니다.`,
        metrics: [
          { label: 'FA 등급', value: `${fa.grade}등급` },
          {
            label: '계약 상태',
            value: c ? `${c.years} ${c.maxEok}억` : '미계약',
            tone: c ? 'accent' : 'amber',
          },
          { label: '2026 WAR', value: fa.stats.war.toFixed(2) },
        ],
        rows: c
          ? [
              {
                label: '행선지 · 구분',
                sublabel: c.details ?? fa.stats.summaryLine,
                value: `${TEAM_ASSETS[c.team].shortName} (${moveLabel})`,
                badge: c.announced,
                badgeTone: 'win',
              },
            ]
          : undefined,
        links: [
          { label: 'FA 시장 전체 보기 →', href: '/fa' },
          { label: '2027 예상 순위 반영 확인 →', href: '/predictions' },
        ],
        followUps: ['아직 미계약 FA 누구 남았어?', '역대 최고액 FA Top 5', '2027 우승 확률 Top 5'],
      };
    }

    const hist = HISTORICAL_MEGA_CONTRACTS.find((c) => c.name === playerName);
    if (hist) {
      return {
        intent: 'FA_HISTORY',
        categoryLabel: '역대 대형 FA · 다년계약',
        title: `${hist.name} (${TEAM_ASSETS[hist.toTeam].shortName} · ${hist.yearsLabel} ${hist.totalEok}억)`,
        summary: `${hist.signedDate} 체결된 ${hist.contractType}(${hist.moveType}) 계약입니다. ${hist.highlight}`,
        metrics: [
          { label: '최대 총액', value: `${hist.totalEok}억`, tone: 'accent' },
          { label: '연평균(AAV)', value: `${(hist.totalEok / hist.totalYears).toFixed(1)}억` },
          { label: '계약 기간', value: hist.yearsLabel },
        ],
        links: [{ label: '역대 대형 FA 아카이브 →', href: '/fa?tab=history' }],
        followUps: ['역대 최고액 FA Top 5', '연평균 최고액 누구야?', '아직 미계약 FA 누구 남았어?'],
      };
    }
  }

  if (hasAny(norm, ['미계약', '남은 fa', '안 한 fa', '계약 안', '누가 남'])) {
    const unsigned = FA_2027.filter((f) => !f.contract);
    return {
      intent: 'FA_MARKET',
      categoryLabel: `2027 FA 시장 · ${FA_AS_OF} 기준`,
      title: `2027 미계약 FA (${unsigned.length}명)`,
      summary: `2027 FA 승인 22명 중 ${FA_2027.length - unsigned.length}명이 계약 완료되었고, ${unsigned.length}명이 아직 미계약 상태입니다.`,
      rows: unsigned.map((f) => ({
        label: `${f.name} (${TEAM_ASSETS[f.team].shortName} · ${f.stats.role})`,
        sublabel: `${f.grade}등급 · 2026 WAR ${f.stats.war.toFixed(2)}`,
        value: '미계약',
        badge: `${f.grade}등급`,
        badgeTone: 'amber',
      })),
      links: [{ label: 'FA 시장에서 상세 보기 →', href: '/fa' }],
      followUps: ['구자욱 FA 계약 얼마야?', '원태인 계약 규모 알려줘', '2027 우승 확률 Top 5'],
    };
  }

  if (hasAny(norm, ['2028'])) {
    return {
      intent: 'FA_MARKET',
      categoryLabel: '2028 예비 FA 후보',
      title: `2028 FA 예상 후보 (${FA_2028_CANDIDATES.length}명)`,
      summary: '2027 시즌 종료 후 자격 취득이 유력한 주요 예비 FA 후보입니다.',
      rows: FA_2028_CANDIDATES.slice(0, 6).map((c) => ({
        label: `${c.name} (${TEAM_ASSETS[c.team].shortName})`,
        sublabel: c.stats ? `2026 WAR ${c.stats.war.toFixed(2)}` : '2028 예비 FA',
        value: TEAM_ASSETS[c.team].shortName,
      })),
      links: [{ label: '2028 예비 FA 전체 보기 →', href: '/fa' }],
      followUps: ['아직 미계약 FA 누구 남았어?', '역대 최고액 FA Top 5'],
    };
  }

  const signedList = FA_2027.filter((f) => f.contract).sort(
    (a, b) => (b.contract?.maxEok ?? 0) - (a.contract?.maxEok ?? 0),
  );
  return {
    intent: 'FA_MARKET',
    categoryLabel: `2027 FA 시장 · ${FA_AS_OF} 기준`,
    title: `2027 FA 확정 계약 Top 5 (총 ${signedList.length}/${FA_2027.length}명 확정)`,
    summary: `구자욱(8년 308억 SSG 이적)과 원태인(4년 195억 삼성 잔류) 등 대형 계약 ${signedList.length}건이 확정되었습니다.`,
    rows: signedList.slice(0, 5).map((f) => {
      const moveLabel = f.contract!.team === f.team ? '잔류' : '이적';
      return {
        label: `${f.name} (${TEAM_ASSETS[f.contract!.team].shortName})`,
        sublabel: `${moveLabel} · ${f.contract!.years}`,
        value: `${f.contract!.maxEok}억`,
        badge: `${f.grade}등급`,
        badgeTone: moveLabel === '이적' ? 'win' : 'accent',
      };
    }),
    links: [{ label: 'FA 시장 전체 보기 →', href: '/fa' }],
    followUps: ['아직 미계약 FA 누구 남았어?', '역대 최고액 FA Top 5', '2027 우승 확률 Top 5'],
  };
}

function handleTeamWar(norm: string, teamCode: TeamCode | null, year: number | null): ChatAnswer {
  const all = buildAllTeamSeasonWars();

  // 특정 연도 + 특정 구단 팀 WAR (예: "2018 두산 팀 WAR")
  if (teamCode && year && year >= 2017 && year <= SNAPSHOT_MAX_YEAR) {
    const row = all.find((r) => r.teamCode === teamCode && r.year === year);
    if (row) {
      return {
        intent: 'TEAM_WAR_RANKING',
        categoryLabel: '구단 팀 WAR (Sports2i 공식 WAR)',
        title: `${row.year} ${row.seasonShortName} 팀 WAR: ${row.totalWar.toFixed(2)} (역대 ${row.allTimeRank}위)`,
        summary: `타자 WAR ${row.batterWar.toFixed(2)} + 투수 WAR ${row.pitcherWar.toFixed(
          2,
        )} = 합계 ${row.totalWar.toFixed(2)}로, ${row.year}년 리그 ${row.leagueWarRank}위 · 2017–2026 전체 100시즌 중 ${
          row.allTimeRank
        }위입니다.`,
        metrics: [
          { label: '팀 총 WAR', value: row.totalWar.toFixed(2), tone: 'accent' },
          { label: '타자 WAR', value: row.batterWar.toFixed(2) },
          { label: '투수 WAR', value: row.pitcherWar.toFixed(2) },
          { label: '역대 순위', value: `${row.allTimeRank} / 100위`, tone: 'win' },
        ],
        links: [{ label: `${TEAM_ASSETS[teamCode].shortName} 팀 WAR 아카이브 →`, href: `/teams/${teamCode}` }],
        followUps: ['역대 팀 WAR 1위 누구야?', `${TEAM_ASSETS[teamCode].shortName} 역대 베스트10`, '스탯티즈 WAR이랑 왜 달라?'],
      };
    }
  }

  // 특정 구단의 연도별 최고 팀 WAR
  if (teamCode) {
    const report = buildTeamWarReport(teamCode);
    const peak = report.teamPeak;
    return {
      intent: 'TEAM_WAR_RANKING',
      categoryLabel: `${report.shortName} 팀 WAR (2017–2026)`,
      title: `${report.teamName} 역대 최고 팀 WAR: ${peak ? `${peak.year}년 ${peak.totalWar.toFixed(2)}` : '-'}`,
      summary: peak
        ? `${report.shortName}의 2017–2026 최고 팀 WAR 시즌은 ${peak.year}년(${peak.totalWar.toFixed(
            2,
          )}, 타자 ${peak.batterWar.toFixed(2)} + 투수 ${peak.pitcherWar.toFixed(2)})이며, 전체 100시즌 중 역대 ${
            peak.allTimeRank
          }위입니다.`
        : `${report.shortName} 팀 WAR 기록입니다.`,
      rows: [...report.teamSeasons]
        .sort((a, b) => b.totalWar - a.totalWar)
        .slice(0, 5)
        .map((r) => ({
          label: `${r.year} ${r.seasonShortName}${r.isChampion ? ' ★우승' : ''}`,
          sublabel: `타자 ${r.batterWar.toFixed(2)} · 투수 ${r.pitcherWar.toFixed(2)} · 정규 ${r.regularRank}위`,
          value: r.totalWar.toFixed(2),
          badge: `역대 ${r.allTimeRank}위`,
          badgeTone: r.isChampion ? 'accent' : 'default',
        })),
      links: [{ label: `${report.shortName} 연도별 팀 WAR 보기 →`, href: `/teams/${teamCode}` }],
      followUps: ['역대 팀 WAR 1위 누구야?', `${report.shortName} 역대 베스트10`, '스탯티즈 WAR이랑 왜 달라?'],
    };
  }

  // 타자 최강 / 투수 최강 팀 WAR
  if (hasAny(norm, ['타선', '타자 war', '최강 타선'])) {
    const byBat = [...all].sort((a, b) => b.batterWar - a.batterWar);
    return {
      intent: 'TEAM_WAR_RANKING',
      categoryLabel: '역대 KBO 팀 타자 WAR (2017–2026)',
      title: `역대 최강 타선 WAR 1위: ${byBat[0].year} ${byBat[0].seasonShortName} (${byBat[0].batterWar.toFixed(2)})`,
      summary: '2017–2026 100개 팀-시즌 중 타자 WAR 합산 최상위 5팀입니다.',
      rows: byBat.slice(0, 5).map((r, i) => ({
        label: `${i + 1}위 · ${r.year} ${r.seasonShortName}`,
        sublabel: `총 WAR ${r.totalWar.toFixed(2)} (투수 ${r.pitcherWar.toFixed(2)})`,
        value: r.batterWar.toFixed(2),
        badge: r.isChampion ? '우승' : `정규 ${r.regularRank}위`,
        badgeTone: r.isChampion ? 'accent' : 'default',
      })),
      links: [{ label: '역대 100시즌 팀 WAR 보기 →', href: '/teams/LG' }],
      followUps: ['역대 팀 WAR 1위 누구야?', '역대 최강 투수 WAR', '스탯티즈 WAR이랑 왜 달라?'],
    };
  }

  if (hasAny(norm, ['마운드', '투수 war', '최강 투수'])) {
    const byPit = [...all].sort((a, b) => b.pitcherWar - a.pitcherWar);
    return {
      intent: 'TEAM_WAR_RANKING',
      categoryLabel: '역대 KBO 팀 투수 WAR (2017–2026)',
      title: `역대 최강 마운드 WAR 1위: ${byPit[0].year} ${byPit[0].seasonShortName} (${byPit[0].pitcherWar.toFixed(2)})`,
      summary: '2017–2026 100개 팀-시즌 중 투수 WAR 합산 최상위 5팀입니다.',
      rows: byPit.slice(0, 5).map((r, i) => ({
        label: `${i + 1}위 · ${r.year} ${r.seasonShortName}`,
        sublabel: `총 WAR ${r.totalWar.toFixed(2)} (타자 ${r.batterWar.toFixed(2)})`,
        value: r.pitcherWar.toFixed(2),
        badge: r.isChampion ? '우승' : `정규 ${r.regularRank}위`,
        badgeTone: r.isChampion ? 'accent' : 'default',
      })),
      links: [{ label: '역대 100시즌 팀 WAR 보기 →', href: '/teams/HANWHA' }],
      followUps: ['역대 팀 WAR 1위 누구야?', '역대 최강 타선 WAR', '스탯티즈 WAR이랑 왜 달라?'],
    };
  }

  // 전체 역대 팀 WAR Top 5
  return {
    intent: 'TEAM_WAR_RANKING',
    categoryLabel: '역대 KBO 팀 WAR 100시즌 (2017–2026)',
    title: `역대 KBO 팀 WAR 1위: ${all[0].year} ${all[0].seasonShortName} (${all[0].totalWar.toFixed(2)})`,
    summary: `타자·투수 공식 WAR이 동시 공개된 2017–2026년 100개 팀-시즌 합산 기준, ${all[0].year} ${all[0].seasonShortName}가 ${all[0].totalWar.toFixed(
      2,
    )}로 역대 1위입니다.`,
    rows: all.slice(0, 5).map((r) => ({
      label: `${r.allTimeRank}위 · ${r.year} ${r.seasonShortName}`,
      sublabel: `타자 ${r.batterWar.toFixed(2)} + 투수 ${r.pitcherWar.toFixed(2)}`,
      value: r.totalWar.toFixed(2),
      badge: r.isChampion ? '우승' : `정규 ${r.regularRank}위`,
      badgeTone: r.isChampion ? 'accent' : 'default',
    })),
    footnote: '네이버 스포츠(Sports2i) 공식 WAR 합산 기준입니다.',
    links: [{ label: '역대 팀 WAR 100시즌 전체 보기 →', href: '/teams/LG' }],
    followUps: ['역대 최강 타선 WAR', '역대 최강 투수 WAR', '스탯티즈 WAR이랑 왜 달라?'],
  };
}

function handleTeamBest10(teamCode: TeamCode | null): ChatAnswer {
  const code = teamCode ?? 'LG';
  const hist = getTeamHistorySnapshot(code);
  if (!hist) {
    return buildFallbackAnswer('구단 히스토리');
  }
  const topFive = [...hist.bestTen]
    .sort((a, b) => b.winner.war - a.winner.war)
    .slice(0, 5);

  return {
    intent: 'TEAM_BEST10',
    categoryLabel: `${hist.shortName} 프랜차이즈 아카이브 (2008–2026)`,
    title: `${hist.teamName} 역대 베스트 10 (합산 WAR ${hist.totalBestTenWar.toFixed(2)})`,
    summary: `2008–2026 동안 한국시리즈 우승 ${hist.summary.championshipYears.length}회(${
      hist.summary.championshipYears.length > 0 ? hist.summary.championshipYears.join('·') : '없음'
    }), 가을야구 ${hist.summary.postseasonCount}회 진출을 기록했습니다. 단일 시즌 포지션별 최고 WAR 상위 5인입니다.`,
    metrics: [
      { label: 'KS 우승', value: `${hist.summary.championshipYears.length}회`, tone: 'accent' },
      { label: '가을야구', value: `${hist.summary.postseasonCount}회` },
      { label: '베스트10 WAR', value: hist.totalBestTenWar.toFixed(2), tone: 'win' },
    ],
    rows: topFive.map((s) => ({
      label: `${s.label} · ${s.winner.name}`,
      sublabel: `${s.winner.year} 시즌 · ${s.winner.headlineStat}`,
      value: `WAR ${s.winner.war.toFixed(2)}`,
      badge: `${s.winner.year}`,
    })),
    links: [{ label: `${hist.shortName} 베스트10 야구장 포메이션 보기 →`, href: `/teams/${code}` }],
    followUps: [`${hist.shortName} 역대 최고 팀 WAR`, `${hist.shortName} 2027 외국인 현황`, '역대 팀 WAR 1위 누구야?'],
  };
}

function handlePitchMix(playerName: string | null): ChatAnswer | null {
  if (!playerName) return null;
  const snap = getSeasonSnapshot(SNAPSHOT_MAX_YEAR);
  const pit = snap?.pitchers.find((p) => p.name === playerName);
  const report = getPitcherScoutingReport(pit?.playerId ?? '', playerName);
  if (!report) return null;

  return {
    intent: 'PLAYER_PITCH_MIX',
    categoryLabel: '공식 PTS 투수 구종 스카우팅',
    title: `${report.name} 구종 레퍼토리 · 평균 구속`,
    summary: `주무기는 ${report.primaryPitch.label}(${report.primaryPitch.rate.toFixed(
      1,
    )}% · 평균 ${report.primaryPitch.speed.toFixed(1)}km/h)이며, 최고 평균 구속은 ${report.maxAvgSpeed.toFixed(
      1,
    )}km/h(완급 편차 ${report.speedTunnelDifferential.toFixed(1)}km/h)입니다.`,
    metrics: [
      { label: '최고 평균구속', value: `${report.maxAvgSpeed.toFixed(1)}km/h`, tone: 'accent' },
      { label: '패스트볼', value: `${report.fastballShare.toFixed(0)}%` },
      { label: '변화구', value: `${(report.breakingShare + report.offspeedShare).toFixed(0)}%` },
    ],
    rows: report.pitches.slice(0, 5).map((p) => ({
      label: p.label,
      sublabel: `구사율 ${p.rate.toFixed(1)}%`,
      value: `${p.speed.toFixed(1)} km/h`,
    })),
    links: [
      { label: `${report.name} 상세 스카우팅 →`, href: `/players/${report.playerId}` },
      { label: '투수 구종 맞대결 비교 →', href: '/compare' },
    ],
    followUps: ['원태인 계약 규모 알려줘', '2026 투수 WAR 1위', '2027 우승 확률 Top 5'],
  };
}

function handleAllTimeMilestone(norm: string, playerName: string | null): ChatAnswer {
  const report = getAllTimeRecordsSnapshot();
  if (!report) return buildFallbackAnswer('통산 기록');

  // 특정 선수의 마일스톤 카운트다운
  if (playerName) {
    const playerMilestones = report.milestones.filter((m) => m.name === playerName);
    if (playerMilestones.length > 0) {
      return {
        intent: 'ALL_TIME_MILESTONE',
        categoryLabel: '현역 대기록 카운트다운',
        title: `${playerName} KBO 대기록 달성 현황`,
        summary: `${playerName} 선수가 임박한 주요 KBO 마일스톤 카운트다운입니다.`,
        rows: playerMilestones.slice(0, 4).map((m) => ({
          label: `${m.milestoneLabel}`,
          sublabel: `현재 ${m.current.toLocaleString()}${m.unit} (${m.progressPct.toFixed(1)}%) · 26년 ${m.lastSeasonValue}${m.unit}`,
          value: `앞으로 ${m.remaining.toLocaleString()}${m.unit}`,
          badge: m.likelyNextSeason ? '2027 달성 유력' : '도전 중',
          badgeTone: m.likelyNextSeason ? 'win' : 'default',
        })),
        links: [
          { label: `${playerName} 선수 상세 →`, href: `/players/${playerMilestones[0].playerId}` },
          { label: '통산 랭킹 · 대기록 전체 →', href: '/records?tab=ALL_TIME' },
        ],
        followUps: ['통산 홈런 1위 누구야?', '통산 안타 Top 5', '양현종 200승 몇 승 남았어?'],
      };
    }
  }

  // 통산 랭킹 카테고리별 조회
  const categoryMap: Array<[string, readonly string[]]> = [
    ['hitter_hr', ['홈런']],
    ['hitter_hits', ['안타']],
    ['hitter_rbi', ['타점']],
    ['hitter_sb', ['도루']],
    ['pitcher_wins', ['다승', '승리', '200승']],
    ['pitcher_so', ['탈삼진', '삼진']],
    ['pitcher_saves', ['세이브']],
    ['pitcher_holds', ['홀드']],
  ];

  for (const [catId, keys] of categoryMap) {
    if (hasAny(norm, keys)) {
      const lb = report.leaderboards.find((l) => l.id === catId);
      if (lb) {
        const top = lb.leaders[0];
        return {
          intent: 'ALL_TIME_MILESTONE',
          categoryLabel: 'KBO 공식 통산 랭킹',
          title: `KBO 통산 ${lb.shortLabel} Top 5 (1위: ${top.name})`,
          summary: `KBO 공식 기록실 보정 기준 통산 ${lb.shortLabel} 1위는 ${top.name}(${top.value.toLocaleString()}${lb.unit})입니다.`,
          rows: lb.leaders.slice(0, 5).map((l) => ({
            label: `${l.rank}위 · ${l.name}`,
            sublabel: `${l.teamShortName} · ${l.seasons}시즌 (${l.firstYear}–${l.lastYear})`,
            value: `${l.value.toLocaleString()}${lb.unit}`,
            badge: l.isActive ? '현역' : undefined,
            badgeTone: 'win',
          })),
          links: [{ label: '11개 부문 통산 Top 20 보기 →', href: '/records?tab=ALL_TIME' }],
          followUps: ['최정 550홈런 몇 개 남았어?', '양현종 200승 몇 승 남았어?', '역대 팀 WAR 1위 누구야?'],
        };
      }
    }
  }

  // 기본: 주요 현역 대기록 카운트다운 Top 5
  return {
    intent: 'ALL_TIME_MILESTONE',
    categoryLabel: '현역 대기록 카운트다운',
    title: '2027 달성 임박 KBO 현역 대기록 Top 5',
    summary: '2026 시즌 종료 기준 KBO 주요 통산 마일스톤 돌파가 임박한 현역 선수들입니다.',
    rows: report.milestones.slice(0, 5).map((m) => ({
      label: `${m.name} (${m.teamShortName}) · ${m.milestoneLabel}`,
      sublabel: `현재 ${m.current.toLocaleString()}${m.unit} (${m.progressPct.toFixed(1)}%)`,
      value: `-${m.remaining.toLocaleString()}${m.unit}`,
      badge: m.likelyNextSeason ? '2027 유력' : undefined,
      badgeTone: 'win',
    })),
    links: [{ label: '통산 Top 20 · 대기록 전체 →', href: '/records?tab=ALL_TIME' }],
    followUps: ['최정 550홈런 몇 개 남았어?', '통산 홈런 Top 5', '통산 안타 Top 5'],
  };
}

function handlePostseason(norm: string, year: number | null): ChatAnswer {
  if (hasAny(norm, ['목록', '리스트', '12개년', '최근 10년', '역대 우승'])) {
    return {
      intent: 'POSTSEASON_HISTORY',
      categoryLabel: '포스트시즌 아카이브 (2015–2026)',
      title: '최근 KBO 한국시리즈 우승팀 (2015–2026)',
      summary: '와일드카드 결정전이 도입된 2015년부터 2026년까지의 한국시리즈 우승팀 목록입니다.',
      rows: POSTSEASON_YEARS.slice(0, 6).map((y) => {
        const ps = POSTSEASON_BY_YEAR[y];
        const ks = ps.series[3];
        const w = ks.teams.find((t) => t.team === ks.winner)?.wins ?? 4;
        const l = ks.teams.find((t) => t.team !== ks.winner)?.wins ?? 0;
        return {
          label: `${y}년 · ${TEAM_ASSETS[ps.champion].name}`,
          sublabel: `준우승 ${TEAM_ASSETS[ps.runnerUp].shortName} (${w}승 ${l}패)`,
          value: '우승',
          badge: `${y}`,
          badgeTone: y === 2026 ? 'accent' : 'default',
        };
      }),
      links: [{ label: '12개년 포스트시즌 대진표 →', href: '/postseason' }],
      followUps: ['2026 한국시리즈 우승팀은?', '2025 한국시리즈 결과', '드림 매치는 어떻게 써?'],
    };
  }

  const targetYear = year && year >= 2015 && year <= 2026 ? year : 2026;
  const ps = getPostseasonYear(targetYear);
  const ks = ps.series[3];
  const w = ks.teams.find((t) => t.team === ks.winner)?.wins ?? 4;
  const l = ks.teams.find((t) => t.team !== ks.winner)?.wins ?? 0;

  return {
    intent: 'POSTSEASON_HISTORY',
    categoryLabel: `${targetYear} 포스트시즌`,
    title: `${targetYear} 한국시리즈 우승: ${TEAM_ASSETS[ps.champion].name}`,
    summary: ps.headline,
    metrics: [
      { label: '우승', value: TEAM_ASSETS[ps.champion].shortName, tone: 'accent' },
      { label: '준우승', value: TEAM_ASSETS[ps.runnerUp].shortName },
      { label: 'KS 전적', value: `${w}승 ${l}패`, tone: 'win' },
    ],
    rows: ps.series.map((s) => {
      const sw = s.teams.find((t) => t.team === s.winner)?.wins ?? 0;
      const sl = s.teams.find((t) => t.team !== s.winner)?.wins ?? 0;
      return {
        label: s.title,
        sublabel: `${TEAM_ASSETS[s.teams[0].team].shortName} vs ${TEAM_ASSETS[s.teams[1].team].shortName}`,
        value: `${TEAM_ASSETS[s.winner].shortName} ${sw}-${sl}`,
      };
    }),
    links: [
      { label: `${targetYear} 사다리 대진표 보기 →`, href: `/postseason?year=${targetYear}` },
      { label: '드림 매치 시뮬레이터 →', href: '/postseason?sim=1' },
    ],
    followUps: ['2015–2026 우승팀 목록', '2027 우승 확률 1위 팀은?', '역대 팀 WAR 1위 누구야?'],
  };
}

function handleTeamSeason(teamCode: TeamCode | null, year: number): ChatAnswer {
  const safeYear = Math.min(SNAPSHOT_MAX_YEAR, Math.max(2008, year));
  const snap = getSeasonSnapshot(safeYear);
  if (!snap) return buildFallbackAnswer('팀 성적');

  if (teamCode) {
    const row = snap.teams.find((s) => findTeam(s.teamCode, s.shortName, s.teamName)?.code === teamCode);
    if (row) {
      return {
        intent: 'TEAM_SEASON',
        categoryLabel: `${safeYear} 정규시즌`,
        title: `${safeYear} ${TEAM_ASSETS[teamCode].name} 정규시즌 ${row.rank}위`,
        summary: `${row.gamesPlayed}경기 ${row.wins}승 ${row.losses}패 ${row.draws}무 (승률 ${row.winRate.toFixed(
          3,
        ).replace(/^0/, '')})를 기록했습니다.`,
        metrics: [
          { label: '정규 순위', value: `${row.rank}위`, tone: 'accent' },
          { label: '전적', value: `${row.wins}승 ${row.losses}패 ${row.draws}무` },
          { label: '승률', value: row.winRate.toFixed(3).replace(/^0/, '') },
          { label: '게임차', value: row.gameBehind === 0 ? '-' : `${row.gameBehind}` },
        ],
        links: [
          { label: `${safeYear} ${TEAM_ASSETS[teamCode].shortName} 상세 →`, href: `/teams/${teamCode}?year=${safeYear}` },
          { label: `${safeYear} 기록실 보기 →`, href: `/records?year=${safeYear}` },
        ],
        followUps: [`${TEAM_ASSETS[teamCode].shortName} 2027 예상 순위`, `${TEAM_ASSETS[teamCode].shortName} 역대 최고 팀 WAR`],
      };
    }
  }

  return {
    intent: 'TEAM_SEASON',
    categoryLabel: `${safeYear} 정규시즌 순위`,
    title: `${safeYear} KBO 정규시즌 상위 5개 구단`,
    summary: `${safeYear} 정규시즌 1위는 ${snap.teams[0]?.teamName}(${snap.teams[0]?.wins}승 ${snap.teams[0]?.losses}패)입니다.`,
    rows: snap.teams.slice(0, 5).map((s) => ({
      label: `${s.rank}위 · ${s.teamName}`,
      sublabel: `${s.wins}승 ${s.losses}패 ${s.draws}무`,
      value: s.winRate.toFixed(3).replace(/^0/, ''),
    })),
    links: [{ label: `${safeYear} 전체 순위표 보기 →`, href: `/records?year=${safeYear}` }],
    followUps: ['2027 우승 확률 Top 5', `${safeYear} 타자 WAR 1위`, `${safeYear} 한국시리즈 우승팀은?`],
  };
}

function handlePlayerOrLeader(norm: string, playerName: string | null, year: number): ChatAnswer | null {
  const safeYear = Math.min(SNAPSHOT_MAX_YEAR, Math.max(2008, year));
  const snap = getSeasonSnapshot(safeYear);
  if (!snap) return null;

  // 시즌 타이틀 / WAR 1위 질문
  if (!playerName && hasAny(norm, ['1위', '왕', '최고', 'top'])) {
    if (hasAny(norm, ['투수 war', '투수 1위'])) {
      const top = [...snap.pitchers].sort((a, b) => b.war - a.war).slice(0, 5);
      return {
        intent: 'PLAYER_SEASON',
        categoryLabel: `${safeYear} 투수 WAR Top 5`,
        title: `${safeYear} 투수 WAR 1위: ${top[0].name} (${top[0].war.toFixed(2)})`,
        summary: `${safeYear} 시즌 공식 투수 WAR 최상위 5명입니다.`,
        rows: top.map((p, i) => ({
          label: `${i + 1}위 · ${p.name} (${p.team})`,
          sublabel: `${p.wins}승 ${p.losses}패 · ERA ${p.era.toFixed(2)} · ${p.strikeouts}K`,
          value: `WAR ${p.war.toFixed(2)}`,
        })),
        links: [{ label: `${safeYear} 기록실 투수 탭 →`, href: `/records?year=${safeYear}` }],
        followUps: [`${safeYear} 타자 WAR 1위`, `${top[0].name} 구종 알려줘`],
      };
    }
    if (hasAny(norm, ['홈런'])) {
      const top = [...snap.hitters].sort((a, b) => b.homeRuns - a.homeRuns).slice(0, 5);
      return {
        intent: 'PLAYER_SEASON',
        categoryLabel: `${safeYear} 홈런 랭킹`,
        title: `${safeYear} 홈런왕: ${top[0].name} (${top[0].homeRuns}홈런)`,
        summary: `${safeYear} 시즌 홈런 최상위 5명입니다.`,
        rows: top.map((h, i) => ({
          label: `${i + 1}위 · ${h.name} (${h.team})`,
          sublabel: `타율 ${h.avg.toFixed(3).replace(/^0/, '')} · OPS ${h.ops.toFixed(3).replace(/^0/, '')} · WAR ${h.war.toFixed(2)}`,
          value: `${h.homeRuns}홈런`,
        })),
        links: [{ label: `${safeYear} 타이틀 홀더 보기 →`, href: `/records?year=${safeYear}` }],
        followUps: [`${safeYear} 타자 WAR 1위`, `${safeYear} 투수 WAR 1위`],
      };
    }
    if (hasAny(norm, ['타자 war', '타자 1위', 'war 1위', 'mvp'])) {
      const top = [...snap.hitters].sort((a, b) => b.war - a.war).slice(0, 5);
      return {
        intent: 'PLAYER_SEASON',
        categoryLabel: `${safeYear} 타자 WAR Top 5`,
        title: `${safeYear} 타자 WAR 1위: ${top[0].name} (${top[0].war.toFixed(2)})`,
        summary: `${safeYear} 시즌 공식 타자 WAR 최상위 5명입니다.`,
        rows: top.map((h, i) => ({
          label: `${i + 1}위 · ${h.name} (${h.team})`,
          sublabel: `타율 ${h.avg.toFixed(3).replace(/^0/, '')} · ${h.homeRuns}홈런 · OPS ${h.ops.toFixed(3).replace(/^0/, '')}`,
          value: `WAR ${h.war.toFixed(2)}`,
        })),
        links: [{ label: `${safeYear} 기록실 타자 탭 →`, href: `/records?year=${safeYear}` }],
        followUps: [`${safeYear} 투수 WAR 1위`, `${safeYear} 홈런왕`, '역대 팀 WAR 1위 누구야?'],
      };
    }
  }

  if (!playerName) return null;

  const matchesPlayer = (registeredName: string) => {
    if (registeredName === playerName) return true;
    if (registeredName.length >= 2 && playerName.includes(registeredName)) return true;
    const parts = playerName.split(' ').filter((p) => p.length >= 2);
    return parts.some((p) => registeredName === p);
  };

  const hitter = snap.hitters.find((h) => matchesPlayer(h.name));
  if (hitter) {
    return {
      intent: 'PLAYER_SEASON',
      categoryLabel: `${safeYear} 시즌 타자 기록`,
      title: `${hitter.name} (${hitter.team} · ${safeYear})`,
      summary: `${safeYear} 시즌 ${hitter.games}경기 타율 ${hitter.avg.toFixed(3).replace(/^0/, '')}, ${hitter.homeRuns}홈런, ${hitter.rbi}타점, OPS ${hitter.ops
        .toFixed(3)
        .replace(/^0/, '')}, WAR ${hitter.war.toFixed(2)}를 기록했습니다.`,
      metrics: [
        { label: 'WAR', value: hitter.war.toFixed(2), tone: 'accent' },
        { label: '타율', value: hitter.avg.toFixed(3).replace(/^0/, '') },
        { label: '홈런 / 타점', value: `${hitter.homeRuns}HR · ${hitter.rbi}RBI` },
        { label: 'OPS', value: hitter.ops.toFixed(3).replace(/^0/, '') },
      ],
      links: [
        { label: `${hitter.name} 통산·백분위 상세 →`, href: `/players/${hitter.playerId}` },
        { label: '선수 비교 페이지 →', href: '/compare' },
      ],
      followUps: [`${safeYear} 타자 WAR 1위`, '2027 우승 확률 Top 5'],
    };
  }

  const pitcher = snap.pitchers.find((p) => matchesPlayer(p.name));
  if (pitcher) {
    const hasPitchReport = Boolean(getPitcherScoutingReport(pitcher.playerId, pitcher.name));
    return {
      intent: 'PLAYER_SEASON',
      categoryLabel: `${safeYear} 시즌 투수 기록`,
      title: `${pitcher.name} (${pitcher.team} · ${safeYear})`,
      summary: `${safeYear} 시즌 ${pitcher.games}경기 ${pitcher.wins}승 ${pitcher.losses}패 ${
        pitcher.saves > 0 ? `${pitcher.saves}세이브 ` : ''
      }평균자책 ${pitcher.era.toFixed(2)}, ${pitcher.strikeouts}탈삼진, WHIP ${pitcher.whip.toFixed(
        2,
      )}, WAR ${pitcher.war.toFixed(2)}를 기록했습니다.`,
      metrics: [
        { label: 'WAR', value: pitcher.war.toFixed(2), tone: 'accent' },
        { label: '평균자책(ERA)', value: pitcher.era.toFixed(2) },
        { label: '승-패', value: `${pitcher.wins}승 ${pitcher.losses}패` },
        { label: '탈삼진 / WHIP', value: `${pitcher.strikeouts}K · ${pitcher.whip.toFixed(2)}` },
      ],
      links: [
        { label: `${pitcher.name} 통산·구종 상세 →`, href: `/players/${pitcher.playerId}` },
        { label: '선수 비교 페이지 →', href: '/compare' },
      ],
      followUps: [
        ...(hasPitchReport ? [`${pitcher.name} 구종 알려줘`] : []),
        `${safeYear} 투수 WAR 1위`,
      ],
    };
  }

  return null;
}

function buildFallbackAnswer(query: string, pathname?: string): ChatAnswer {
  return {
    intent: 'FALLBACK_HELP',
    categoryLabel: '무료 내장 도우미 안내',
    title: '이 질문은 아직 직접 찾기 어려워요',
    summary:
      '무료 내장 도우미는 외부 AI 없이 앱에 담긴 실제 KBO 데이터(2008–2026 기록 · FA · 2027 예측 · 외인 3+1 · 팀 WAR · 구종 · 앱 사용법)만 정확히 찾아 답합니다. 아래처럼 질문해 보시면 바로 알려드릴게요!',
    rows: [
      { label: '2027 예측 · 외인', sublabel: '예: "두산 외국인 현황", "외국인 아직 미정인 팀"', value: '/predictions' },
      { label: 'FA · 대형 계약', sublabel: '예: "구자욱 FA 얼마야?", "역대 최고액 FA Top 5"', value: '/fa' },
      { label: '선수 · 구단 기록', sublabel: '예: "2026 오스틴 성적", "원태인 구종", "역대 팀 WAR 1위"', value: '/records' },
      { label: '앱 사용법 FAQ', sublabel: '예: "앱 설치 방법", "스탯티즈 WAR이랑 왜 달라?"', value: 'FAQ' },
    ],
    footnote: query ? `입력하신 질문: "${query.slice(0, 60)}"` : undefined,
    links: [
      { label: '2027 순위 예측 →', href: '/predictions' },
      { label: 'FA 시장 →', href: '/fa' },
      { label: '기록실 →', href: '/records' },
    ],
    followUps: getContextualSuggestions(pathname),
  };
}

/**
 * 완전 무료 내장 KBO 챗봇 엔진.
 * 외부 API 호출 없이 앱 내장 스냅샷과 도메인 엔진만 조회해 100% 검증된 데이터로 답변한다.
 */
export function answerChatQuestion(
  rawMessage: string,
  pathname?: string,
  liveForeign?: { rosters: Record<TeamCode, ForeignPlayerSlot2027[]>; asOf?: string },
): ChatAnswer {
  const message = rawMessage.trim();
  if (!message) {
    return buildFallbackAnswer('', pathname);
  }

  const norm = normalizeText(message);
  const teamCode = extractTeamCode(message);
  const year = extractYear(message);
  const playerName = findMentionedPlayerName(message, year);

  // 1) 앱 사용법 · 데이터 출처 FAQ 우선
  const faq = handleFaq(norm);
  if (faq) return faq;

  // 2) 외국인 3명 + 아시아쿼터 1명
  if (hasAny(norm, ['외국인', '외인', '용병', '아시아쿼터', '아쿼', '미정'])) {
    return handleForeignRoster(norm, teamCode, liveForeign);
  }

  // 2-b) 2027 구단별 주전 라인업 · 선발 로테이션 · 후보 명단 (Depth Chart)
  if (
    hasAny(norm, [
      '주전',
      '뎁스',
      '라인업',
      '로스터',
      '로테이션',
      '후보 명단',
      '백업',
      '선발진',
      '불펜진',
      '마무리 투수',
    ])
  ) {
    return handleTeamDepthChart(norm, teamCode, liveForeign);
  }

  // 3) 투수 구종 · 구속 스카우팅
  if (hasAny(norm, ['구종', '구속', '직구', '슬라이더', '체인지업', '커브', '포크', 'pts', '레퍼토리'])) {
    const pitch = handlePitchMix(playerName);
    if (pitch) return pitch;
  }

  // 4) 역대 대형 FA · 100억 클럽 · 연평균 · 누적 총액
  if (
    hasAny(norm, ['역대 최고액', '역대 fa', '100억', '연평균', 'aav', '누적 총액', '대형 계약']) ||
    (hasAny(norm, ['역대']) && hasAny(norm, ['fa', '계약', '연봉', '총액']))
  ) {
    return handleFaHistory(norm);
  }

  // 5) 2027·2028 FA 시장 및 특정 선수 계약
  if (hasAny(norm, ['fa', '에프에이', '미계약', '계약 규모', '얼마야', '얼마 받았', '얼마에', '행선지'])) {
    return handleFaMarket(norm, playerName);
  }

  // 6) 2027 시즌 순위·우승 확률·스토브리그 변동
  if (
    year === 2027 ||
    hasAny(norm, ['2027', '우승 확률', '예상 순위', '스토브리그', '최대 상승', '최대 유출'])
  ) {
    return handleSeason2027Preview(norm, teamCode);
  }

  // 7) 구단 팀 WAR & 역대 KBO 팀 WAR 100시즌
  if (
    (hasAny(norm, ['팀 war', '팀war', '역대 war', '최강 타선', '최강 마운드', '최강 투수']) ||
      (hasAny(norm, ['역대', '최고']) && hasAny(norm, ['war']) && (teamCode !== null || hasAny(norm, ['팀'])))) &&
    !hasAny(norm, ['타자 war 1위', '투수 war 1위'])
  ) {
    return handleTeamWar(norm, teamCode, year);
  }

  // 8) 구단 프랜차이즈 역대 베스트 10
  if (hasAny(norm, ['베스트10', '베스트 10', '역대 베스트', '프랜차이즈'])) {
    return handleTeamBest10(teamCode);
  }

  // 9) 통산 랭킹 Top 20 & 현역 대기록 카운트다운
  if (
    hasAny(norm, ['통산', '대기록', '마일스톤', '몇 개 남', '몇 승 남', '카운트다운', '550홈런', '200승', '2500안타'])
  ) {
    return handleAllTimeMilestone(norm, playerName);
  }

  // 10) 포스트시즌 · 한국시리즈 결과
  if (hasAny(norm, ['한국시리즈', '코시', '포스트시즌', '우승팀', '가을야구'])) {
    return handlePostseason(norm, year);
  }

  // 11) 특정 선수 성적 또는 시즌 타이틀 1위
  const playerAns = handlePlayerOrLeader(norm, playerName, year ?? SNAPSHOT_MAX_YEAR);
  if (playerAns) return playerAns;

  // 12) 특정 구단/연도 정규시즌 순위
  if (teamCode || hasAny(norm, ['순위', '승패', '정규시즌', '몇 위'])) {
    return handleTeamSeason(teamCode, year ?? SNAPSHOT_MAX_YEAR);
  }

  return buildFallbackAnswer(message, pathname);
}
