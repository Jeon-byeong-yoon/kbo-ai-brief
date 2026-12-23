import { getSeasonSnapshot } from '@/lib/snapshots';
import {
  FOREIGN_ROSTERS_2027,
  OFFSEASON_MOVE_SEEDS_2027,
  type ForeignPlayerSlot2027,
} from '@/lib/season-2027-preview';
import { FA_2027, FA_AS_OF } from '@/lib/fa-market';
import { resolveHitterPosition } from '@/lib/player-positions';
import { inningsToOuts } from '@/lib/player-career';
import { findTeam, TEAM_ASSETS, type TeamCode } from '@/lib/team-assets';
import type { SeasonHitterRecord, SeasonPitcherRecord } from '@/types/season';

export type DepthTag =
  | 'NEW'
  | '외인 재계약'
  | '외인 NEW'
  | '아쿼 재계약'
  | '아쿼 NEW'
  | '미계약 FA'
  | '아직 미정';

export interface DepthPlayerItem {
  id: string;
  playerId?: string;
  name: string;
  position: string;
  /** 주전 / 로테이션 / 마무리 / 필승조 / 후보 */
  tier: 'STARTER' | 'BACKUP';
  /** 보직 라벨 (예: 1선발, 마무리, 필승조, 주전, 2순위 후보) */
  roleBadge?: string;
  war2026: number | null;
  statSummary: string;
  tags: DepthTag[];
  note?: string;
  isPendingSlot?: boolean;
}

export interface HitterPositionGroup {
  positionKey: 'C' | '1B' | '2B' | '3B' | 'SS' | 'OF' | 'DH';
  label: string;
  starterSlots: number;
  starters: DepthPlayerItem[];
  backups: DepthPlayerItem[];
}

export interface TeamDepthChart2027 {
  teamCode: TeamCode;
  teamName: string;
  shortName: string;
  asOf: string;
  hitters: HitterPositionGroup[];
  rotation: DepthPlayerItem[];
  rotationBackups: DepthPlayerItem[];
  closer: DepthPlayerItem | null;
  setupRelievers: DepthPlayerItem[];
  bullpenBackups: DepthPlayerItem[];
  summary: {
    starterHittersCount: number;
    backupHittersCount: number;
    rotationCount: number;
    bullpenCount: number;
    newAcquisitionsCount: number;
    unsignedFaCount: number;
    pendingForeignCount: number;
  };
}

/**
 * 2026 스냅샷에 존재했던 외국인·아시아쿼터 선수 중 2027 재계약하지 않아 이탈한 등록명 집합.
 * (2027 FOREIGN_ROSTERS_2027에 재계약으로 남은 선수는 이 집합에 넣지 않는다.)
 */
const DEPARTED_FOREIGN_2026 = new Set<string>([
  // 타자 이탈
  '에레디아',
  '페라자',
  '카메론',
  '세베리노',
  '블레인',
  '아데를린',
  '마드리스',
  '데일',
  '브룩스',
  '쿠싱',
  // 투수 이탈
  '잭로그',
  '벤자민',
  '화이트',
  '페덱',
  '로건',
  '테일러',
  '웰스',
  '카라스코',
  '에르난데스',
  '보스',
  '유토',
  '로젠버그',
  '리오스',
  '버하겐',
  '클레빈저',
  '와일스',
  '해치',
  '치리노스',
  '쿄야마',
  '플렉센',
  '미야지',
  '타무라',
  '베니지아노',
  '스기모토',
  '긴지로',
  '타케다',
  '짐머맨',
]);

/** 2027 외국인 타자 신규 영입 / 미정 슬롯의 예상 수비 포지션 */
const NEW_FOREIGN_HITTER_POSITION: Record<string, '1루수' | '외야수'> = {
  '리스 하인즈': '외야수',
  '에드워드 줄리엔': '1루수',
  '스튜어트 페어차일드': '외야수',
  '타일러 록클리어': '1루수',
};

const PENDING_FOREIGN_HITTER_POSITION: Partial<Record<TeamCode, '1루수' | '외야수'>> = {
  DOOSAN: '1루수',
};

/** 2027 재계약 외국인·아시아쿼터 풀네임 ↔ 2026 KBO 등록명 매칭 */
function matchRegisteredName(fullName: string, registeredName: string): boolean {
  if (fullName === registeredName) return true;
  if (registeredName.length >= 2 && fullName.includes(registeredName)) return true;
  const parts = fullName.split(' ').filter((p) => p.length >= 2);
  return parts.some((p) => p === registeredName);
}

function fmtAvg(n: number): string {
  return n.toFixed(3).replace(/^0/, '');
}

function formatHitterSummary(h: SeasonHitterRecord): string {
  return `타율 ${fmtAvg(h.avg)} · ${h.homeRuns}홈런 · OPS ${fmtAvg(h.ops)} · ${h.games}G`;
}

function formatPitcherSummary(p: SeasonPitcherRecord): string {
  const parts: string[] = [`ERA ${p.era.toFixed(2)}`];
  if (p.saves >= 5) {
    parts.push(`${p.saves}세이브`);
  } else if (p.holds >= 5) {
    parts.push(`${p.holds}홀드`);
  } else {
    parts.push(`${p.wins}승 ${p.losses}패`);
  }
  parts.push(`${p.innings}이닝`);
  return parts.join(' · ');
}

function positionKeyFromDetailed(
  pos: string,
): 'C' | '1B' | '2B' | '3B' | 'SS' | 'OF' | 'DH' {
  switch (pos) {
    case '포수':
      return 'C';
    case '1루수':
      return '1B';
    case '2루수':
      return '2B';
    case '3루수':
      return '3B';
    case '유격수':
      return 'SS';
    case '지명타자':
      return 'DH';
    default:
      return 'OF';
  }
}

function hitterPriorityScore(item: DepthPlayerItem, games2026: number): number {
  const isForeign = item.tags.some((t) => t === '외인 재계약' || t === '외인 NEW');
  const isNew = item.tags.includes('NEW');
  const war = item.war2026 ?? (isForeign ? 3.2 : 0.2);
  // 주전 선발 기준: WAR 중심 + 출전 경기수 가중 + 외국인 주전 우대
  return war * 1.4 + Math.min(games2026, 144) / 35 + (isForeign ? 2.6 : 0) + (isNew ? 0.6 : 0);
}

/**
 * 2027 시즌 특정 구단의 예상 주전 라인업 · 선발 로테이션 · 필승조/마무리 · 주전급 후보 명단(Depth Chart)을 생성한다.
 */
export function buildTeamDepthChart2027(
  teamCode: TeamCode,
  foreignRosterOverride?: ForeignPlayerSlot2027[],
  asOfOverride?: string,
): TeamDepthChart2027 {
  const snap = getSeasonSnapshot(2026);
  if (!snap) {
    throw new Error('2026 season snapshot is unavailable');
  }

  const asset = TEAM_ASSETS[teamCode];
  const foreignRoster = foreignRosterOverride ?? FOREIGN_ROSTERS_2027[teamCode];

  // 미계약 내부 FA 이름 집합
  const unsignedOwnFaNames = new Set(
    FA_2027.filter((f) => f.team === teamCode && !f.contract).map((f) => f.name),
  );

  // 국내 이동(OUT / IN) 맵
  const outHitterNames = new Set(
    OFFSEASON_MOVE_SEEDS_2027.filter((m) => m.fromTeam === teamCode && m.playerType === 'HITTER').map(
      (m) => m.name,
    ),
  );
  const outPitcherNames = new Set(
    OFFSEASON_MOVE_SEEDS_2027.filter((m) => m.fromTeam === teamCode && m.playerType === 'PITCHER').map(
      (m) => m.name,
    ),
  );
  const inMoves = OFFSEASON_MOVE_SEEDS_2027.filter((m) => m.toTeam === teamCode);

  // 2026 투수 이름 집합 (타석 1~2회 들어선 투수가 타자 뎁스에 섞이지 않도록 필터링)
  const teamPitcherNames2026 = new Set(
    snap.pitchers
      .filter((p) => findTeam(p.team)?.code === teamCode)
      .map((p) => p.name),
  );

  // ── 1) 야수진 후보 풀 구성 ─────────────────────────────────────────────
  type RawHitterEntry = {
    item: DepthPlayerItem;
    posKey: 'C' | '1B' | '2B' | '3B' | 'SS' | 'OF' | 'DH';
    score: number;
  };

  const rawHitters: RawHitterEntry[] = [];
  const addedHitterNames = new Set<string>();

  const team2026Hitters = snap.hitters.filter(
    (h) =>
      findTeam(h.team)?.code === teamCode &&
      !outHitterNames.has(h.name) &&
      !DEPARTED_FOREIGN_2026.has(h.name) &&
      !(teamPitcherNames2026.has(h.name) && h.games <= 5),
  );

  // 2027 재계약 외국인 타자 슬롯
  const foreignHitterSlots = foreignRoster.filter((s) => s.category === 'FOREIGN_HITTER');

  for (const h of team2026Hitters) {
    const detailedPos = resolveHitterPosition(h.name, h.position, 2026, h.playerId);
    const posKey = positionKeyFromDetailed(detailedPos);
    const matchedForeign = foreignHitterSlots.find(
      (s) => s.status !== '아직 미정' && matchRegisteredName(s.name, h.name),
    );
    const tags: DepthTag[] = [];
    if (matchedForeign) {
      tags.push(matchedForeign.status === '재계약' ? '외인 재계약' : '외인 NEW');
    }
    if (unsignedOwnFaNames.has(h.name)) {
      tags.push('미계약 FA');
    }

    const item: DepthPlayerItem = {
      id: `h-${h.playerId}`,
      playerId: h.playerId,
      name: matchedForeign ? matchedForeign.name : h.name,
      position: detailedPos,
      tier: 'BACKUP',
      war2026: Number(h.war.toFixed(2)),
      statSummary: formatHitterSummary(h),
      tags,
      note: matchedForeign?.contractText,
    };

    rawHitters.push({
      item,
      posKey,
      score: hitterPriorityScore(item, h.games),
    });
    addedHitterNames.add(h.name);
    if (matchedForeign) addedHitterNames.add(matchedForeign.name);
  }

  // 국내 신규 영입 야수 (FA 이적 · 트레이드 · 보상선수 · 방출 영입)
  for (const move of inMoves.filter((m) => m.playerType === 'HITTER')) {
    if (addedHitterNames.has(move.name)) continue;
    const found =
      snap.hitters.find((h) => h.name === move.name && findTeam(h.team)?.code === move.fromTeam) ??
      snap.hitters.find((h) => h.name === move.name);

    const detailedPos = found
      ? resolveHitterPosition(found.name, found.position, 2026, found.playerId)
      : move.role === '포수'
        ? '포수'
        : move.role === '외야수'
          ? '외야수'
          : '2루수';
    const posKey = positionKeyFromDetailed(detailedPos);
    const item: DepthPlayerItem = {
      id: `h-in-${move.id}`,
      playerId: found?.playerId,
      name: move.name,
      position: detailedPos,
      tier: 'BACKUP',
      war2026: found ? Number(found.war.toFixed(2)) : 0,
      statSummary: found ? formatHitterSummary(found) : '2026 1군 기록 없음',
      tags: ['NEW'],
      note: `${TEAM_ASSETS[move.fromTeam].shortName}→ · ${move.moveType}`,
    };

    rawHitters.push({
      item,
      posKey,
      score: hitterPriorityScore(item, found?.games ?? 0),
    });
    addedHitterNames.add(move.name);
  }

  // 2027 신규 영입 / 아직 미정 외국인 타자
  for (const slot of foreignHitterSlots) {
    if (slot.status === '아직 미정') {
      const pos = PENDING_FOREIGN_HITTER_POSITION[teamCode] ?? '외야수';
      const posKey = positionKeyFromDetailed(pos);
      const item: DepthPlayerItem = {
        id: `h-pending-${teamCode}-${posKey}`,
        name: '아직 미정',
        position: pos,
        tier: 'STARTER',
        roleBadge: '외인 타자 미정',
        war2026: null,
        statSummary: slot.note,
        tags: ['아직 미정'],
        note: slot.contractText,
        isPendingSlot: true,
      };
      rawHitters.push({ item, posKey, score: 6.5 });
      continue;
    }

    if (addedHitterNames.has(slot.name)) continue;
    const pos = NEW_FOREIGN_HITTER_POSITION[slot.name] ?? '외야수';
    const posKey = positionKeyFromDetailed(pos);
    const item: DepthPlayerItem = {
      id: `h-new-foreign-${teamCode}-${slot.name}`,
      name: slot.name,
      position: pos,
      tier: 'STARTER',
      war2026: null,
      statSummary: `${slot.contractText} · ${slot.note}`,
      tags: ['외인 NEW'],
      note: slot.nationality,
    };
    rawHitters.push({ item, posKey, score: 8.5 });
    addedHitterNames.add(slot.name);
  }

  // 포지션별 그룹화 & 주전/후보 배치
  const POS_META: Array<{ key: HitterPositionGroup['positionKey']; label: string; starterSlots: number }> = [
    { key: 'C', label: '포수 (C)', starterSlots: 1 },
    { key: '1B', label: '1루수 (1B)', starterSlots: 1 },
    { key: '2B', label: '2루수 (2B)', starterSlots: 1 },
    { key: '3B', label: '3루수 (3B)', starterSlots: 1 },
    { key: 'SS', label: '유격수 (SS)', starterSlots: 1 },
    { key: 'OF', label: '외야수 (LF · CF · RF)', starterSlots: 3 },
    { key: 'DH', label: '지명타자 (DH)', starterSlots: 1 },
  ];

  const grouped = new Map<HitterPositionGroup['positionKey'], RawHitterEntry[]>();
  for (const meta of POS_META) grouped.set(meta.key, []);
  for (const entry of rawHitters) {
    grouped.get(entry.posKey)!.push(entry);
  }
  for (const entries of grouped.values()) {
    entries.sort((a, b) => b.score - a.score);
  }

  // DH 전문 선수가 없는 구단은 다른 포지션의 차순위 강타자(주전급 백업 1순위)를 예상 DH 주전 후보로 자동 배정
  const dhEntries = grouped.get('DH')!;
  if (dhEntries.length === 0) {
    const overflowCandidates: Array<{ fromKey: HitterPositionGroup['positionKey']; entry: RawHitterEntry }> = [];
    for (const meta of POS_META) {
      if (meta.key === 'DH' || meta.key === 'C') continue;
      const list = grouped.get(meta.key)!;
      if (list.length > meta.starterSlots) {
        overflowCandidates.push({ fromKey: meta.key, entry: list[meta.starterSlots] });
      }
    }
    overflowCandidates.sort((a, b) => b.entry.score - a.entry.score);
    const bestDh = overflowCandidates[0];
    if (bestDh) {
      const fromList = grouped.get(bestDh.fromKey)!;
      const idx = fromList.indexOf(bestDh.entry);
      if (idx >= 0) fromList.splice(idx, 1);
      dhEntries.push({
        ...bestDh.entry,
        posKey: 'DH',
        item: {
          ...bestDh.entry.item,
          roleBadge: `${bestDh.entry.item.position} 겸업 DH`,
        },
      });
    }
  }

  const hitters: HitterPositionGroup[] = POS_META.map((meta) => {
    const list = grouped.get(meta.key)!;
    const starters = list.slice(0, meta.starterSlots).map((e, idx) => ({
      ...e.item,
      tier: 'STARTER' as const,
      roleBadge:
        e.item.roleBadge ??
        (meta.key === 'OF' ? `외야 주전 ${idx + 1}` : '주전'),
    }));
    const maxBackups = meta.key === 'OF' ? 4 : 3;
    const backups = list.slice(meta.starterSlots, meta.starterSlots + maxBackups).map((e, idx) => ({
      ...e.item,
      tier: 'BACKUP' as const,
      roleBadge: `${idx + 1}순위 후보`,
    }));

    return {
      positionKey: meta.key,
      label: meta.label,
      starterSlots: meta.starterSlots,
      starters,
      backups,
    };
  });

  // ── 2) 투수진 로테이션 & 불펜 뎁스 구성 ──────────────────────────────────
  const team2026Pitchers = snap.pitchers.filter(
    (p) =>
      findTeam(p.team)?.code === teamCode &&
      !outPitcherNames.has(p.name) &&
      !DEPARTED_FOREIGN_2026.has(p.name),
  );

  const foreignPitcherSlots = foreignRoster.filter(
    (s) => s.category === 'FOREIGN_PITCHER' || s.category === 'ASIAN_QUOTA',
  );

  type RawPitcherEntry = {
    item: DepthPlayerItem;
    isStarterRole: boolean;
    starterPriority: number;
    relieverPriority: number;
    saves: number;
    holds: number;
  };

  const rawPitchers: RawPitcherEntry[] = [];
  const addedPitcherNames = new Set<string>();

  for (const p of team2026Pitchers) {
    const matchedForeign = foreignPitcherSlots.find(
      (s) => s.status !== '아직 미정' && matchRegisteredName(s.name, p.name),
    );
    const outs = inningsToOuts(p.innings);
    const ip = outs / 3;
    const ipPerGame = p.games > 0 ? ip / p.games : 0;

    // 외국인 선발은 무조건 선발 보직, 국내/아쿼 투수는 경기당 평균 3.2이닝 이상 & 세이브/홀드 적은 경우 선발로 분류
    const isForeignStarter = matchedForeign?.category === 'FOREIGN_PITCHER';
    const isStarterRole =
      isForeignStarter ||
      (ipPerGame >= 3.2 && p.saves <= 1 && p.holds <= 2 && ip >= 35);

    const tags: DepthTag[] = [];
    if (matchedForeign) {
      if (matchedForeign.category === 'ASIAN_QUOTA') {
        tags.push(matchedForeign.status === '재계약' ? '아쿼 재계약' : '아쿼 NEW');
      } else {
        tags.push(matchedForeign.status === '재계약' ? '외인 재계약' : '외인 NEW');
      }
    }
    if (unsignedOwnFaNames.has(p.name)) {
      tags.push('미계약 FA');
    }

    const item: DepthPlayerItem = {
      id: `p-${p.playerId}`,
      playerId: p.playerId,
      name: matchedForeign ? matchedForeign.name : p.name,
      position: isStarterRole ? '선발' : '불펜',
      tier: 'BACKUP',
      war2026: Number(p.war.toFixed(2)),
      statSummary: formatPitcherSummary(p),
      tags,
      note: matchedForeign?.contractText,
    };

    const starterPriority =
      (isForeignStarter ? 10 : 0) +
      (matchedForeign?.category === 'ASIAN_QUOTA' ? 4 : 0) +
      p.war * 1.6 +
      ip / 45;

    const relieverPriority =
      p.war * 1.8 + p.saves * 0.25 + p.holds * 0.16 + Math.min(p.games, 70) / 35;

    rawPitchers.push({
      item,
      isStarterRole,
      starterPriority,
      relieverPriority,
      saves: p.saves,
      holds: p.holds,
    });
    addedPitcherNames.add(p.name);
    if (matchedForeign) addedPitcherNames.add(matchedForeign.name);
  }

  // 국내 신규 영입 투수
  for (const move of inMoves.filter((m) => m.playerType === 'PITCHER')) {
    if (addedPitcherNames.has(move.name)) continue;
    const found =
      snap.pitchers.find((p) => p.name === move.name && findTeam(p.team)?.code === move.fromTeam) ??
      snap.pitchers.find((p) => p.name === move.name);
    const ip = found ? inningsToOuts(found.innings) / 3 : 0;
    const ipPerGame = found && found.games > 0 ? ip / found.games : 0;
    const isStarterRole = move.role === '선발' || (ipPerGame >= 3.2 && ip >= 35);

    const item: DepthPlayerItem = {
      id: `p-in-${move.id}`,
      playerId: found?.playerId,
      name: move.name,
      position: isStarterRole ? '선발' : '불펜',
      tier: 'BACKUP',
      war2026: found ? Number(found.war.toFixed(2)) : 0,
      statSummary: found ? formatPitcherSummary(found) : '2026 1군 기록 없음',
      tags: ['NEW'],
      note: `${TEAM_ASSETS[move.fromTeam].shortName}→ · ${move.moveType}`,
    };

    rawPitchers.push({
      item,
      isStarterRole,
      starterPriority: (found?.war ?? 0) * 1.5 + ip / 45 + 0.5,
      relieverPriority:
        (found?.war ?? 0) * 1.8 +
        (found?.saves ?? 0) * 0.25 +
        (found?.holds ?? 0) * 0.16 +
        0.9,
      saves: found?.saves ?? 0,
      holds: found?.holds ?? 0,
    });
    addedPitcherNames.add(move.name);
  }

  // 2027 신규 영입 / 아직 미정 외국인·아시아쿼터 투수
  const addForeignPitcherSlot = (slot: ForeignPlayerSlot2027, idx: number) => {
    if (slot.status === '아직 미정') {
      rawPitchers.push({
        item: {
          id: `p-pending-${teamCode}-${idx}`,
          name: '아직 미정',
          position: '선발',
          tier: 'STARTER',
          war2026: null,
          statSummary: slot.note,
          tags: ['아직 미정'],
          note: slot.contractText,
          isPendingSlot: true,
        },
        isStarterRole: true,
        starterPriority: 11.5 - idx * 0.2,
        relieverPriority: 0,
        saves: 0,
        holds: 0,
      });
      return;
    }

    if (addedPitcherNames.has(slot.name)) return;
    const isAsian = slot.category === 'ASIAN_QUOTA';
    rawPitchers.push({
      item: {
        id: `p-new-foreign-${teamCode}-${slot.name}`,
        name: slot.name,
        position: '선발',
        tier: 'STARTER',
        war2026: null,
        statSummary: `${slot.contractText} · ${slot.note}`,
        tags: [isAsian ? '아쿼 NEW' : '외인 NEW'],
        note: slot.nationality,
      },
      isStarterRole: true,
      starterPriority: isAsian ? 7.2 : 12.2 - idx * 0.2,
      relieverPriority: isAsian ? 3.0 : 0,
      saves: 0,
      holds: 0,
    });
    addedPitcherNames.add(slot.name);
  };

  foreignPitcherSlots.forEach((slot, idx) => addForeignPitcherSlot(slot, idx));

  // 선발 로테이션 (1–5선발) & 선발 후보군
  const starterPool = rawPitchers
    .filter((p) => p.isStarterRole)
    .sort((a, b) => b.starterPriority - a.starterPriority);

  const rotation = starterPool.slice(0, 5).map((e, idx) => ({
    ...e.item,
    tier: 'STARTER' as const,
    roleBadge: `${idx + 1}선발`,
  }));

  const rotationBackups = starterPool.slice(5, 8).map((e, idx) => ({
    ...e.item,
    tier: 'BACKUP' as const,
    roleBadge: `${idx + 6}선발 후보`,
  }));

  // 불펜: 마무리(1) + 필승조(4) + 불펜 후보(5)
  const relieverPool = rawPitchers
    .filter((p) => !p.isStarterRole)
    .sort((a, b) => b.relieverPriority - a.relieverPriority);

  // 세이브 최다 투수를 마무리(CL)로 지정 (최소 5세이브 이상, 없으면 불펜 1순위)
  const closerCandidate =
    [...relieverPool].sort((a, b) => b.saves - a.saves || b.relieverPriority - a.relieverPriority)[0] ??
    null;

  const closer: DepthPlayerItem | null = closerCandidate
    ? {
        ...closerCandidate.item,
        tier: 'STARTER',
        roleBadge: '마무리 (CL)',
      }
    : null;

  const remainingRelievers = relieverPool.filter((r) => r !== closerCandidate);
  const setupRelievers = remainingRelievers.slice(0, 4).map((e, idx) => ({
    ...e.item,
    tier: 'STARTER' as const,
    roleBadge: idx === 0 ? '셋업맨 (SU)' : '필승조 (RP)',
  }));

  const bullpenBackups = remainingRelievers.slice(4, 10).map((e) => ({
    ...e.item,
    tier: 'BACKUP' as const,
    roleBadge: '불펜 후보',
  }));

  // 요약 지표 계산
  const allShown: DepthPlayerItem[] = [
    ...hitters.flatMap((g) => [...g.starters, ...g.backups]),
    ...rotation,
    ...rotationBackups,
    ...(closer ? [closer] : []),
    ...setupRelievers,
    ...bullpenBackups,
  ];

  return {
    teamCode,
    teamName: asset.name,
    shortName: asset.shortName,
    asOf: asOfOverride ?? '2026-12-23',
    hitters,
    rotation,
    rotationBackups,
    closer,
    setupRelievers,
    bullpenBackups,
    summary: {
      starterHittersCount: hitters.reduce((s, g) => s + g.starters.length, 0),
      backupHittersCount: hitters.reduce((s, g) => s + g.backups.length, 0),
      rotationCount: rotation.length,
      bullpenCount: (closer ? 1 : 0) + setupRelievers.length + bullpenBackups.length,
      newAcquisitionsCount: allShown.filter((p) =>
        p.tags.some((t) => t === 'NEW' || t === '외인 NEW' || t === '아쿼 NEW'),
      ).length,
      unsignedFaCount: allShown.filter((p) => p.tags.includes('미계약 FA')).length,
      pendingForeignCount: allShown.filter((p) => p.isPendingSlot).length,
    },
  };
}
