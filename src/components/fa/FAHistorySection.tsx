'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  formatContractMoveLabel,
  type ContractValueGrade,
  type HistoricalFAArchive,
  type HistoricalMegaContractItem,
  type MegaContractMoveType,
  type MegaContractType,
} from '@/lib/fa-history';
import { TeamBadge } from '@/components/ui/TeamBadge';
import { TEAM_ASSETS, TEAM_CODES, type TeamCode } from '@/lib/team-assets';

interface FAHistorySectionProps {
  data: HistoricalFAArchive;
}

type SortKey = 'TOTAL' | 'AAV' | 'RECENT' | 'VALUE';

function valueGradeBadgeClass(grade: ContractValueGrade): string {
  switch (grade) {
    case '초혜자':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
    case '만족':
      return 'bg-blue-500/15 text-blue-700 dark:text-blue-300';
    case '보통':
      return 'bg-surface2 text-fg2';
    case '아쉬움':
      return 'bg-rose-500/15 text-rose-700 dark:text-rose-300';
  }
}

export const FAHistorySection: React.FC<FAHistorySectionProps> = ({ data }) => {
  const [sortBy, setSortBy] = useState<SortKey>('TOTAL');
  const [contractType, setContractType] = useState<'ALL' | MegaContractType>('ALL');
  const [moveFilter, setMoveFilter] = useState<'ALL' | MegaContractMoveType>('ALL');
  const [teamFilter, setTeamFilter] = useState<'ALL' | TeamCode>('ALL');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const list = data.contracts.filter((c) => {
      if (contractType !== 'ALL' && c.contractType !== contractType) return false;
      if (moveFilter !== 'ALL' && c.moveType !== moveFilter) return false;
      if (teamFilter !== 'ALL' && c.toTeam !== teamFilter && c.fromTeam !== teamFilter) return false;
      if (query.trim() && !c.name.includes(query.trim())) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'AAV') return b.aavEok - a.aavEok || b.totalEok - a.totalEok;
      if (sortBy === 'RECENT') return b.signedDate.localeCompare(a.signedDate) || b.totalEok - a.totalEok;
      if (sortBy === 'VALUE') {
        const aVal = a.costPerWarEok ?? 9999;
        const bVal = b.costPerWarEok ?? 9999;
        if (aVal !== bVal) return aVal - bVal;
        return (b.totalWar ?? -99) - (a.totalWar ?? -99);
      }
      return b.totalEok - a.totalEok || b.aavEok - a.aavEok;
    });
  }, [data.contracts, contractType, moveFilter, teamFilter, query, sortBy]);

  const maxTotalEok = data.summary.highestTotal.totalEok;

  // 인플레이션 SVG 차트 좌표 계산
  const chartW = 860;
  const chartH = 250;
  const padL = 48;
  const padR = 32;
  const padT = 34;
  const padB = 42;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const timeline = data.inflationTimeline;
  const maxChartY = 340;

  const points = timeline.map((m, idx) => {
    const x = padL + (idx / Math.max(1, timeline.length - 1)) * plotW;
    const y = padT + (1 - m.totalEok / maxChartY) * plotH;
    return { ...m, x, y };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  return (
    <div className="flex flex-col gap-5">
      {/* 상단 핵심 요약 KPI */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-card border border-line bg-surface p-4 shadow-card">
          <p className="text-[11px] font-medium text-fg3">역대 단일 최고 총액</p>
          <p className="tnum mt-1 text-[22px] font-extrabold tracking-[-0.03em] text-accent">
            {data.summary.highestTotal.totalEok}억
          </p>
          <p className="mt-0.5 text-[11.5px] text-fg2">
            {data.summary.highestTotal.name} ({TEAM_ASSETS[data.summary.highestTotal.toTeam].shortName} ·{' '}
            {data.summary.highestTotal.yearsLabel})
          </p>
        </div>

        <div className="rounded-card border border-line bg-surface p-4 shadow-card">
          <p className="text-[11px] font-medium text-fg3">역대 최고 연평균 (AAV)</p>
          <p className="tnum mt-1 text-[22px] font-extrabold tracking-[-0.03em] text-fg">
            {data.summary.highestAav.aavEok}억
          </p>
          <p className="mt-0.5 text-[11.5px] text-fg2">
            {data.summary.highestAav.name} ({data.summary.highestAav.signedDate})
          </p>
        </div>

        <div className="rounded-card border border-line bg-surface p-4 shadow-card">
          <p className="text-[11px] font-medium text-fg3">수록 100억 클럽</p>
          <p className="tnum mt-1 text-[22px] font-extrabold tracking-[-0.03em] text-fg">
            {data.summary.club100Count}건
          </p>
          <p className="mt-0.5 text-[11.5px] text-fg2">
            전체 {data.summary.totalContracts}건 ({data.fromYear}~{data.toYear})
          </p>
        </div>

        <div className="rounded-card border border-line bg-surface p-4 shadow-card">
          <p className="text-[11px] font-medium text-fg3">최고 WAR 가성비 (2017~)</p>
          {data.summary.bestValue ? (
            <>
              <p className="tnum mt-1 text-[22px] font-extrabold tracking-[-0.03em] text-emerald-600 dark:text-emerald-400">
                {data.summary.bestValue.costPerWarEok}억
                <span className="ml-0.5 text-[12px] font-semibold text-fg3">/WAR</span>
              </p>
              <p className="mt-0.5 text-[11.5px] text-fg2">
                {data.summary.bestValue.name} ({data.summary.bestValue.startYear}~ · WAR{' '}
                {data.summary.bestValue.totalWar?.toFixed(1)})
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm text-fg3">-</p>
          )}
        </div>
      </div>

      {/* 2008~2026 KBO 대형 계약 최고액 인플레이션 추이 그래프 + 누적 총액 Top 5 */}
      <div className="grid gap-5 lg:grid-cols-[1.65fr_1fr]">
        <section className="rounded-card border border-line bg-surface p-5 shadow-card">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-accent">FA · 비FA 다년계약 몸값 변천사</p>
              <h2 className="mt-0.5 text-[17px] font-bold tracking-[-0.025em] text-fg">
                2008~2026 KBO 단일 계약 최고액 추이
              </h2>
              <p className="mt-0.5 text-xs text-fg3">
                2008~2010 다년계약 금지기 이후 50억 → 100억(2016 최형우) → 150억(2017 이대호) → 170억(2024 류현진) → 308억(2026 구자욱)까지 6배 급등
              </p>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <div className="min-w-[660px]">
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="h-auto w-full overflow-visible"
                role="img"
                aria-label="2008~2026 KBO 단일 계약 최고액 변천사 그래프"
              >
                <defs>
                  <linearGradient id="faInflationGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgb(var(--c-accent) / 0.24)" />
                    <stop offset="100%" stopColor="rgb(var(--c-accent) / 0.01)" />
                  </linearGradient>
                </defs>

                {[0, 100, 200, 300].map((tick) => {
                  const y = padT + (1 - tick / maxChartY) * plotH;
                  return (
                    <g key={tick}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={chartW - padR}
                        y2={y}
                        stroke="rgb(var(--c-line) / 0.7)"
                        strokeDasharray={tick === 0 ? undefined : '3 3'}
                      />
                      <text
                        x={padL - 8}
                        y={y + 3.5}
                        textAnchor="end"
                        className="tnum fill-fg3 text-[10px]"
                      >
                        {tick}억
                      </text>
                    </g>
                  );
                })}

                <path d={areaPath} fill="url(#faInflationGrad)" />
                <path
                  d={linePath}
                  fill="none"
                  stroke="rgb(var(--c-accent))"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {points.map((p, idx) => {
                  const isTop = idx >= points.length - 2;
                  const isFirst = idx === 0;
                  const isLast = idx === points.length - 1;
                  // 인접한 2026년 2월(노시환 307)과 12월(구자욱 308) 및 양 끝 라벨 겹침 방지
                  const labelOffsetY = idx === points.length - 2 ? 20 : -11;
                  const anchor = isFirst ? 'start' : isLast ? 'end' : 'middle';
                  const labelX = isFirst ? p.x + 2 : isLast ? p.x - 2 : p.x;
                  return (
                    <g key={`${p.signedDate}-${p.playerName}`}>
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={isTop ? 5.5 : 4.2}
                        className={isTop ? 'fill-accent stroke-surface' : 'fill-surface stroke-accent'}
                        strokeWidth="2.2"
                      />
                      <text
                        x={labelX}
                        y={p.y + labelOffsetY}
                        textAnchor={anchor}
                        className={`tnum text-[10.5px] font-bold ${isTop ? 'fill-accent' : 'fill-fg'}`}
                      >
                        {p.playerName} {p.totalEok}억
                      </text>
                      <text
                        x={p.x}
                        y={padT + plotH + 18}
                        textAnchor="middle"
                        className="tnum fill-fg3 text-[10px]"
                      >
                        {p.signedDate.slice(2)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </section>

        {/* 다년·FA 누적 총액 역대 Top 5 */}
        <section className="rounded-card border border-line bg-surface p-5 shadow-card">
          <p className="text-xs font-semibold text-accent">통산 다년·FA 수입 랭킹</p>
          <h2 className="mt-0.5 text-[17px] font-bold tracking-[-0.025em] text-fg">
            역대 FA·비FA 누적 총액 Top 5
          </h2>
          <p className="mt-0.5 text-xs text-fg3">
            구자욱이 2026년 12월 308억 계약으로 사상 첫 누적 400억을 돌파했습니다.
          </p>

          <div className="mt-4 flex flex-col gap-2.5">
            {data.cumulativeLeaders.map((leader) => (
              <Link
                key={leader.playerId}
                href={`/players/${leader.playerId}`}
                className="group flex items-center justify-between gap-3 rounded-control border border-line bg-surface2/45 px-3.5 py-2.5 transition-colors hover:border-accent/50"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`tnum flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      leader.rank === 1
                        ? 'bg-amber-500 text-white'
                        : 'bg-surface text-fg2 border border-line'
                    }`}
                  >
                    {leader.rank}
                  </span>
                  <TeamBadge team={leader.latestTeam} size={26} radius={7} />
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-bold text-fg group-hover:text-accent">
                      {leader.name}
                    </p>
                    <p className="truncate text-[11px] text-fg3">{leader.breakdown}</p>
                  </div>
                </div>
                <span className="tnum shrink-0 text-[15px] font-extrabold text-fg">
                  {leader.totalEok}억
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* 역대 대형 계약 랭킹 & 실제 성적·WAR 가성비 아카이브 */}
      <section className="rounded-card border border-line bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-hair p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="text-[17px] font-bold tracking-[-0.025em] text-fg">
              KBO 역대 대형 FA · 비FA 다년계약 ({data.fromYear}~{data.toYear})
            </h2>
            <p className="mt-0.5 text-xs text-fg3">
              각 계약 이후 실제 1군 누적 성적과 2017~2026 공식 WAR 기준 1WAR당 비용(억/WAR)을 자동 산출합니다.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="search"
              aria-label="역대 계약 선수 검색"
              placeholder="선수 검색"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="min-w-0 flex-1 rounded-control border border-line bg-surface px-3 py-1.5 text-[12.5px] text-fg outline-none placeholder:text-fg3 sm:w-36 sm:flex-none"
            />
            <select
              aria-label="구단 필터"
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value as 'ALL' | TeamCode)}
              className="rounded-control border border-line bg-surface px-2.5 py-1.5 text-[12.5px] text-fg"
            >
              <option value="ALL">전체 구단</option>
              {TEAM_CODES.map((code) => (
                <option key={code} value={code}>
                  {TEAM_ASSETS[code].name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 정렬 & 필터 바 */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hair px-4 py-3 sm:px-5">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['TOTAL', '총액 순'],
                ['AAV', '연평균(AAV) 순'],
                ['RECENT', '최신 순'],
                ['VALUE', 'WAR 가성비 순'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSortBy(key)}
                className={`rounded-chip px-3 py-1 text-[12px] font-semibold transition-colors ${
                  sortBy === key
                    ? 'bg-fg text-surface'
                    : 'bg-surface2 text-fg2 hover:text-fg'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex rounded-control bg-track p-[2px]">
              {(
                [
                  ['ALL', '전체'],
                  ['FA', 'FA'],
                  ['NON_FA', '비FA 다년'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setContractType(val)}
                  className={`rounded-chip px-2.5 py-1 text-[11.5px] transition-colors ${
                    contractType === val
                      ? 'bg-thumb font-semibold text-fg shadow-thumb'
                      : 'font-medium text-fg2 hover:text-fg'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex rounded-control bg-track p-[2px]">
              {(
                [
                  ['ALL', '전체'],
                  ['이적', '이적'],
                  ['잔류', '잔류'],
                  ['해외복귀', '해외복귀'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setMoveFilter(val)}
                  className={`rounded-chip px-2.5 py-1 text-[11.5px] transition-colors ${
                    moveFilter === val
                      ? 'bg-thumb font-semibold text-fg shadow-thumb'
                      : 'font-medium text-fg2 hover:text-fg'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 계약 리스트 */}
        <div className="p-4 sm:p-5">
          {filtered.length === 0 ? (
            <p className="py-12 text-center text-sm text-fg3">조건에 맞는 역대 계약이 없습니다.</p>
          ) : (
            <div className="grid gap-3">
              {filtered.map((item, idx) => (
                <HistoricalContractCard
                  key={item.id}
                  item={item}
                  rank={idx + 1}
                  maxTotalEok={maxTotalEok}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

const HistoricalContractCard: React.FC<{
  item: HistoricalMegaContractItem;
  rank: number;
  maxTotalEok: number;
}> = ({ item, rank, maxTotalEok }) => {
  const barWidth = Math.max(10, Math.round((item.totalEok / maxTotalEok) * 100));
  const moveLabel = formatContractMoveLabel(item);

  return (
    <div className="rounded-control border border-line bg-surface p-3.5 transition-colors hover:border-accent/45 sm:p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* 좌측: 순위 + 구단 + 선수 + 계약 타입 */}
        <div className="flex min-w-0 items-center gap-3 sm:w-[270px] sm:shrink-0">
          <span
            className={`tnum flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
              rank <= 3 ? 'bg-accent text-white' : 'bg-surface2 text-fg2'
            }`}
          >
            {rank}
          </span>
          <TeamBadge team={item.toTeam} size={36} radius={9} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                href={`/players/${item.playerId}`}
                className="truncate text-[14.5px] font-bold text-fg hover:text-accent hover:underline"
              >
                {item.name}
              </Link>
              <span
                className={`rounded-chip px-1.5 py-0.5 text-[10px] font-bold ${
                  item.contractType === 'FA'
                    ? 'bg-accent-soft text-accent'
                    : 'bg-purple-500/15 text-purple-700 dark:text-purple-300'
                }`}
              >
                {item.contractType === 'FA' ? 'FA' : '비FA 다년'}
              </span>
              {item.isRecordAtSigning && (
                <span className="rounded-chip bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                  당시 최고액
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11.5px] text-fg3">
              {moveLabel} · {item.position} · {item.signedDate} 체결
            </p>
          </div>
        </div>

        {/* 중앙: 총액 막대 + 연평균 + 한줄 요약 */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <span className="tnum text-[17px] font-extrabold tracking-[-0.03em] text-fg">
              {item.yearsLabel} {item.totalEok}억원
            </span>
            <span className="tnum text-xs font-semibold text-fg2">
              연평균 {item.aavEok}억
            </span>
            <span className="tnum text-[11px] text-fg3">
              ({item.startYear}~{item.endYear})
            </span>
          </div>

          <div className="mt-1.5 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-surface2">
            <div
              className="h-full rounded-full bg-accent/85"
              style={{ width: `${barWidth}%` }}
            />
          </div>

          <p className="mt-1.5 text-[12px] text-fg2">{item.highlight}</p>

          {/* 실제 계약 기간 성적 */}
          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px]">
            {item.status === 'UPCOMING' ? (
              <span className="rounded-chip bg-surface2 px-2 py-0.5 font-semibold text-fg2">
                {item.startYear} 시즌부터 계약 개시 예정
              </span>
            ) : (
              <>
                <span className="rounded-chip bg-surface2 px-2 py-0.5 font-semibold text-fg2">
                  {item.status === 'COMPLETED'
                    ? `계약 완료 (${item.elapsedSeasons}시즌)`
                    : `진행 중 (${item.elapsedSeasons}/${item.totalYears}시즌)`}
                </span>
                {item.performanceSummary && (
                  <span className="tnum text-fg2">{item.performanceSummary}</span>
                )}
              </>
            )}
          </div>
        </div>

        {/* 우측: 공식 WAR & 1WAR당 비용 가성비 배지 */}
        <div className="flex shrink-0 items-center justify-end sm:w-[155px] sm:flex-col sm:items-end sm:gap-1">
          {item.totalWar !== null ? (
            <>
              <div className="flex items-center gap-1.5">
                <span className="tnum text-[13.5px] font-bold text-fg">
                  WAR {item.totalWar.toFixed(2)}
                </span>
                {item.valueGrade && (
                  <span
                    className={`rounded-chip px-2 py-0.5 text-[10.5px] font-bold ${valueGradeBadgeClass(item.valueGrade)}`}
                  >
                    {item.valueGrade}
                  </span>
                )}
              </div>
              <span className="tnum ml-2 text-[11px] text-fg3 sm:ml-0">
                {item.costPerWarEok !== null
                  ? `1WAR당 ${item.costPerWarEok}억 (${item.warSeasons}시즌)`
                  : `WAR 저조 (${item.warSeasons}시즌)`}
              </span>
            </>
          ) : (
            <span className="text-[11px] text-fg3">
              {item.status === 'UPCOMING' ? 'WAR 집계 예정' : '2017 이전(WAR 미제공)'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
