'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  FranchiseBestSlot,
  FranchiseSlotId,
  TeamFranchiseHistory,
} from '@/lib/team-history';
import { TEAM_ASSETS, TeamCode } from '@/lib/team-assets';
import { TeamBadge } from '@/components/ui/TeamBadge';
import { TeamWarSection } from '@/components/teams/TeamWarSection';

const FIELD_COORDS: Record<FranchiseSlotId, { left: string; top: string }> = {
  OF2: { left: '50%', top: '14%' },
  OF1: { left: '20%', top: '24%' },
  OF3: { left: '80%', top: '24%' },
  SS: { left: '34%', top: '43%' },
  '2B': { left: '66%', top: '43%' },
  '3B': { left: '19%', top: '61%' },
  '1B': { left: '81%', top: '61%' },
  P: { left: '50%', top: '58%' },
  C: { left: '50%', top: '84%' },
  DH: { left: '84%', top: '84%' },
};

const rate = (n: number) => n.toFixed(3).replace(/^0/, '');

export const TeamHistorySection: React.FC<{
  teamCode: TeamCode;
  activeYear: number;
  onSelectYear: (year: number) => void;
}> = ({ teamCode, activeYear, onSelectYear }) => {
  const [data, setData] = useState<TeamFranchiseHistory | null>(null);
  const [loading, setLoading] = useState(true);
  const [chartMode, setChartMode] = useState<'RANK' | 'WINRATE'>('RANK');
  const [selectedSlotId, setSelectedSlotId] = useState<FranchiseSlotId>('P');

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setData(null);
    fetch(`/api/teams/${teamCode}/history`)
      .then((res) => res.json())
      .then((json) => {
        if (!alive) return;
        if (json.success && json.data) {
          setData(json.data as TeamFranchiseHistory);
        }
      })
      .catch(() => {
        // ignore
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [teamCode]);

  const timelineCoords = useMemo(() => {
    if (!data || data.timeline.length === 0) return null;
    const W = 860;
    const H = 240;
    const PAD_L = 46;
    const PAD_R = 24;
    const PAD_T = 30;
    const PAD_B = 38;
    const plotW = W - PAD_L - PAD_R;
    const plotH = H - PAD_T - PAD_B;
    const rows = data.timeline;
    const maxRank = Math.max(10, ...rows.map((r) => r.teamCount));

    const toX = (idx: number) =>
      rows.length <= 1 ? PAD_L + plotW / 2 : PAD_L + (idx / (rows.length - 1)) * plotW;

    const minWr = Math.min(0.32, ...rows.map((r) => r.winRate)) - 0.02;
    const maxWr = Math.max(0.66, ...rows.map((r) => r.winRate)) + 0.02;

    const toY = (r: TeamFranchiseHistory['timeline'][number]) => {
      if (chartMode === 'RANK') {
        // 1위가 최상단, 10위가 최하단
        return PAD_T + ((r.regularRank - 1) / (maxRank - 1)) * plotH;
      }
      return PAD_T + (1 - (r.winRate - minWr) / Math.max(0.05, maxWr - minWr)) * plotH;
    };

    const pts = rows.map((r, idx) => ({
      row: r,
      x: toX(idx),
      y: toY(r),
    }));
    const linePath = pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const psCutY = PAD_T + ((5 - 1) / (maxRank - 1)) * plotH;
    const halfWrY = PAD_T + (1 - (0.5 - minWr) / Math.max(0.05, maxWr - minWr)) * plotH;

    return { W, H, PAD_L, PAD_R, PAD_T, plotH, maxRank, pts, linePath, psCutY, halfWrY };
  }, [data, chartMode]);

  if (loading) {
    return (
      <section className="rounded-card border border-line bg-surface p-6 text-center shadow-card">
        <div className="mx-auto mb-2.5 h-6 w-6 animate-spin rounded-full border-2 border-line border-t-accent" />
        <p className="text-xs text-fg3">
          {TEAM_ASSETS[teamCode].name} 19개년(2008~2026) 타임라인과 프랜차이즈 역대 베스트 10을 집계하는 중입니다.
        </p>
      </section>
    );
  }

  if (!data) return null;

  const activeSlot: FranchiseBestSlot | undefined =
    data.bestTen.find((s) => s.slotId === selectedSlotId) ?? data.bestTen[0];

  return (
    <div className="flex flex-col gap-5">
      {/* 1. 구단 19개년(2008~2026) 순위 · 승률 변천사 타임라인 */}
      <section
        aria-label={`${data.teamName} 역대 순위 타임라인`}
        className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hair pb-3.5">
          <div>
            <span className="text-xs font-semibold text-accent">
              구단 {data.fromYear}~{data.toYear} 히스토리 ({data.summary.totalSeasons}시즌)
            </span>
            <h2 className="mt-0.5 text-[17px] font-bold tracking-[-0.025em] text-fg">
              {data.teamName} 연도별 순위 · 승률 타임라인
            </h2>
            <p className="mt-0.5 text-xs text-fg3">
              그래프의 연도 점을 클릭하면 해당 시즌의 구단 상세 기록으로 즉시 전환됩니다.
            </p>
          </div>

          <div className="flex gap-1 rounded-control bg-track p-[3px]">
            {(
              [
                { key: 'RANK', label: '정규 순위 추이' },
                { key: 'WINRATE', label: '연도별 승률' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setChartMode(tab.key)}
                className={`rounded-chip px-3 py-1 text-xs transition-colors ${
                  chartMode === tab.key
                    ? 'bg-thumb font-bold text-fg shadow-thumb'
                    : 'font-medium text-fg2 hover:text-fg'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* 4대 히스토리 요약 KPI */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-control border border-line bg-surface2/45 p-3">
            <p className="text-[11px] font-semibold text-fg3">한국시리즈 우승 ({data.fromYear}~)</p>
            <p className="tnum mt-1 text-[18px] font-extrabold text-accent">
              {data.summary.championshipYears.length}회
            </p>
            <p className="tnum mt-0.5 truncate text-[11px] text-fg2">
              {data.summary.championshipYears.length > 0
                ? data.summary.championshipYears.join(' · ')
                : '해당 기간 우승 없음'}
            </p>
          </div>

          <div className="rounded-control border border-line bg-surface2/45 p-3">
            <p className="text-[11px] font-semibold text-fg3">가을야구 진출</p>
            <p className="tnum mt-1 text-[18px] font-extrabold text-fg">
              {data.summary.postseasonCount}회
              <span className="ml-1 text-xs font-medium text-fg3">
                / {data.summary.totalSeasons}시즌
              </span>
            </p>
            <p className="tnum mt-0.5 text-[11px] text-fg2">
              진출률 {Math.round((data.summary.postseasonCount / data.summary.totalSeasons) * 100)}%
            </p>
          </div>

          <div className="rounded-control border border-line bg-surface2/45 p-3">
            <p className="text-[11px] font-semibold text-fg3">기간 평균 승률</p>
            <p className="tnum mt-1 text-[18px] font-extrabold text-fg">
              {rate(data.summary.avgWinRate)}
            </p>
            <p className="tnum mt-0.5 text-[11px] text-fg2">
              {data.fromYear}~{data.toYear} 정규시즌 평균
            </p>
          </div>

          <div className="rounded-control border border-line bg-surface2/45 p-3">
            <p className="text-[11px] font-semibold text-fg3">최고 승률 시즌</p>
            <p className="tnum mt-1 text-[18px] font-extrabold text-accent">
              {data.summary.bestSeason.year}년 ({rate(data.summary.bestSeason.winRate)})
            </p>
            <p className="tnum mt-0.5 text-[11px] text-fg2">
              {data.summary.bestSeason.wins}승 {data.summary.bestSeason.losses}패 · 정규{' '}
              {data.summary.bestSeason.regularRank}위
            </p>
          </div>
        </div>

        {/* 타임라인 SVG 차트 */}
        {timelineCoords && (
          <div className="mt-4 overflow-x-auto rounded-control border border-line bg-surface2/20 p-3">
            <div className="min-w-[680px]">
              <svg
                viewBox={`0 0 ${timelineCoords.W} ${timelineCoords.H}`}
                className="h-auto w-full overflow-visible"
                role="img"
                aria-label={`${data.teamName} 연도별 ${chartMode === 'RANK' ? '순위' : '승률'} 타임라인`}
              >
                {/* 가이드 밴드/기준선 */}
                {chartMode === 'RANK' ? (
                  <>
                    <rect
                      x={timelineCoords.PAD_L}
                      y={timelineCoords.PAD_T}
                      width={timelineCoords.W - timelineCoords.PAD_L - timelineCoords.PAD_R}
                      height={timelineCoords.psCutY - timelineCoords.PAD_T}
                      fill="rgb(var(--c-accent) / 0.06)"
                    />
                    <line
                      x1={timelineCoords.PAD_L}
                      y1={timelineCoords.psCutY}
                      x2={timelineCoords.W - timelineCoords.PAD_R}
                      y2={timelineCoords.psCutY}
                      stroke="rgb(var(--c-accent) / 0.35)"
                      strokeWidth="1.2"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={timelineCoords.W - timelineCoords.PAD_R - 4}
                      y={timelineCoords.psCutY - 5}
                      textAnchor="end"
                      className="fill-accent text-[10px] font-semibold"
                    >
                      가을야구권 (1~5위)
                    </text>
                    {[1, 5, 10].map((rk) => {
                      const y =
                        timelineCoords.PAD_T +
                        ((rk - 1) / (timelineCoords.maxRank - 1)) * timelineCoords.plotH;
                      return (
                        <g key={rk}>
                          <line
                            x1={timelineCoords.PAD_L}
                            y1={y}
                            x2={timelineCoords.W - timelineCoords.PAD_R}
                            y2={y}
                            stroke="rgb(var(--c-line) / 0.65)"
                            strokeWidth="1"
                          />
                          <text
                            x={timelineCoords.PAD_L - 8}
                            y={y + 3.5}
                            textAnchor="end"
                            className="tnum fill-fg3 text-[10px]"
                          >
                            {rk}위
                          </text>
                        </g>
                      );
                    })}
                  </>
                ) : (
                  <>
                    <line
                      x1={timelineCoords.PAD_L}
                      y1={timelineCoords.halfWrY}
                      x2={timelineCoords.W - timelineCoords.PAD_R}
                      y2={timelineCoords.halfWrY}
                      stroke="rgb(var(--c-accent) / 0.45)"
                      strokeWidth="1.4"
                      strokeDasharray="4 4"
                    />
                    <text
                      x={timelineCoords.PAD_L - 8}
                      y={timelineCoords.halfWrY + 3.5}
                      textAnchor="end"
                      className="tnum fill-accent text-[10px] font-bold"
                    >
                      .500
                    </text>
                  </>
                )}

                {/* 꺾은선 */}
                <path
                  d={timelineCoords.linePath}
                  fill="none"
                  stroke="rgb(var(--c-accent))"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* 연도별 노드 */}
                {timelineCoords.pts.map(({ row, x, y }) => {
                  const isSelected = row.year === activeYear;
                  return (
                    <g
                      key={row.year}
                      onClick={() => onSelectYear(row.year)}
                      className="cursor-pointer"
                    >
                      {row.isChampion && (
                        <circle
                          cx={x}
                          cy={y}
                          r={9.5}
                          fill="rgb(var(--c-accent) / 0.18)"
                        />
                      )}
                      <circle
                        cx={x}
                        cy={y}
                        r={isSelected ? 6 : row.isChampion ? 5 : 3.8}
                        fill={
                          isSelected || row.isChampion
                            ? 'rgb(var(--c-accent))'
                            : 'rgb(var(--c-surface))'
                        }
                        stroke="rgb(var(--c-accent))"
                        strokeWidth="2.2"
                      />
                      <text
                        x={x}
                        y={y - 11}
                        textAnchor="middle"
                        className={`tnum text-[10px] ${
                          row.isChampion || isSelected
                            ? 'fill-accent font-extrabold'
                            : 'fill-fg2 font-semibold'
                        }`}
                      >
                        {chartMode === 'RANK'
                          ? row.isChampion
                            ? `★${row.regularRank}위`
                            : `${row.regularRank}위`
                          : rate(row.winRate)}
                      </text>
                      <text
                        x={x}
                        y={timelineCoords.H - 14}
                        textAnchor="middle"
                        className={`tnum text-[10.5px] ${
                          isSelected ? 'fill-accent font-bold' : 'fill-fg2 font-medium'
                        }`}
                      >
                        {String(row.year).slice(2)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        )}
      </section>

      {/* 2. 구단 프랜차이즈 단일 시즌 역대 베스트 10 (2017~2026 공식 WAR 기준) */}
      {data.bestTen.length > 0 && (
        <section
          aria-label={`${data.teamName} 프랜차이즈 역대 베스트 10`}
          className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hair pb-3.5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-accent">
                  프랜차이즈 역대 베스트 10 ({data.warFromYear}~{data.toYear} 공식 WAR 기준)
                </span>
                <span className="rounded-chip bg-accent-soft px-2.5 py-0.5 text-[11px] font-bold text-accent">
                  베스트 10 합산 WAR {data.totalBestTenWar.toFixed(2)}
                </span>
              </div>
              <h2 className="mt-1 text-[17px] font-bold tracking-[-0.025em] text-fg">
                {data.teamName} 유니폼을 입은 포지션별 단일 시즌 최강 라인업
              </h2>
            </div>
            <span className="text-[11px] text-fg3">
              포지션을 클릭하면 역대 차점 후보를 비교합니다
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* 좌측 7칸: 야구장 다이아몬드 포메이션 */}
            <div className="rounded-control border border-line bg-surface2/30 p-3.5 lg:col-span-7">
              <div className="relative mx-auto aspect-[4/3.5] w-full max-w-[600px] overflow-hidden rounded-card border border-line bg-surface shadow-inner">
                <svg
                  viewBox="0 0 600 520"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  aria-hidden="true"
                >
                  <defs>
                    <radialGradient id="franchiseFieldGlow" cx="50%" cy="84%" r="75%">
                      <stop offset="0%" stopColor="rgb(var(--c-accent) / 0.14)" />
                      <stop offset="65%" stopColor="rgb(var(--c-accent) / 0.05)" />
                      <stop offset="100%" stopColor="rgb(var(--c-accent) / 0.01)" />
                    </radialGradient>
                  </defs>
                  <path
                    d="M 300 445 L 45 190 A 350 350 0 0 1 555 190 Z"
                    fill="url(#franchiseFieldGlow)"
                    stroke="rgb(var(--c-accent) / 0.28)"
                    strokeWidth="2"
                  />
                  <polygon
                    points="300,220 425,332 300,445 175,332"
                    fill="rgb(var(--c-accent) / 0.07)"
                    stroke="rgb(var(--c-accent) / 0.42)"
                    strokeWidth="2"
                  />
                  <circle
                    cx="300"
                    cy="332"
                    r="16"
                    fill="rgb(var(--c-accent) / 0.14)"
                    stroke="rgb(var(--c-accent) / 0.45)"
                    strokeWidth="1.5"
                  />
                </svg>

                {data.bestTen.map((slot) => {
                  const coords = FIELD_COORDS[slot.slotId];
                  const isSelected = activeSlot?.slotId === slot.slotId;
                  return (
                    <button
                      key={slot.slotId}
                      type="button"
                      onClick={() => setSelectedSlotId(slot.slotId)}
                      style={{ left: coords.left, top: coords.top }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-control border px-2.5 py-1.5 text-left transition-all ${
                        isSelected
                          ? 'z-20 scale-105 border-accent bg-surface shadow-card ring-2 ring-accent/25'
                          : 'z-10 border-line bg-surface/95 shadow-sm hover:z-20 hover:border-accent/50'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <TeamBadge team={teamCode} size={18} radius={5} />
                        <div className="min-w-0">
                          <span className="block text-[9.5px] font-bold text-accent">
                            {slot.shortLabel}
                          </span>
                          <p className="truncate text-[12px] font-bold leading-tight text-fg">
                            {String(slot.winner.year).slice(2)} {slot.winner.name}
                          </p>
                        </div>
                      </div>
                      <p className="tnum mt-0.5 text-[10px] font-semibold text-fg2">
                        {slot.winner.headlineStat}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 우측 5칸: 선택 포지션 1위 & 역대 차점 후보 */}
            <div className="flex flex-col justify-between rounded-control border border-line bg-surface2/30 p-4 lg:col-span-5">
              {activeSlot && (
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-hair pb-2.5">
                    <div>
                      <span className="text-xs font-semibold text-accent">포지션별 역대 WAR 경합</span>
                      <h3 className="mt-0.5 text-[15.5px] font-bold text-fg">
                        {activeSlot.label}
                      </h3>
                    </div>
                    <span className="tnum rounded-chip bg-accent-soft px-2 py-0.5 text-xs font-bold text-accent">
                      {activeSlot.winner.year} 커리어 하이
                    </span>
                  </div>

                  {/* 포지션 빠른 전환 칩 */}
                  <div className="mt-3 flex flex-wrap gap-1">
                    {data.bestTen.map((slot) => {
                      const active = slot.slotId === activeSlot.slotId;
                      return (
                        <button
                          key={slot.slotId}
                          type="button"
                          onClick={() => setSelectedSlotId(slot.slotId)}
                          className={`rounded-chip px-2 py-0.5 text-[11px] transition-colors ${
                            active
                              ? 'bg-accent font-bold text-white'
                              : 'bg-surface font-medium text-fg2 hover:text-fg'
                          }`}
                        >
                          {slot.shortLabel.replace(/\s*\(.+\)/, '')}
                        </button>
                      );
                    })}
                  </div>

                  {/* 1위 + 차점 후보 리스트 */}
                  <div className="mt-3 space-y-2">
                    {[activeSlot.winner, ...activeSlot.runnersUp].map((cand, idx) => {
                      const isWinner = idx === 0;
                      const pct = Math.max(
                        15,
                        Math.min(100, (cand.war / Math.max(0.1, activeSlot.winner.war)) * 100),
                      );
                      return (
                        <div
                          key={`${cand.playerId}-${cand.year}`}
                          className={`rounded-control border p-3 ${
                            isWinner
                              ? 'border-accent/50 bg-surface shadow-sm'
                              : 'border-line bg-surface/75'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className={`tnum flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                                  isWinner
                                    ? 'bg-accent text-white'
                                    : 'bg-surface2 text-fg3'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <Link
                                    href={`/players/${cand.playerId}`}
                                    className="text-[13.5px] font-bold text-fg hover:text-accent hover:underline"
                                  >
                                    {cand.name}
                                  </Link>
                                  <span className="tnum rounded-chip bg-surface2 px-1.5 py-0.5 text-[10px] font-bold text-fg2">
                                    {cand.year} 시즌
                                  </span>
                                  {isWinner && (
                                    <span className="rounded-chip bg-accent-soft px-1.5 py-0.5 text-[10px] font-bold text-accent">
                                      역대 1위
                                    </span>
                                  )}
                                </div>
                                <p className="tnum mt-0.5 text-[11px] text-fg2">{cand.subStat}</p>
                              </div>
                            </div>
                            <span className="tnum text-[13.5px] font-extrabold text-accent">
                              {cand.headlineStat}
                            </span>
                          </div>

                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface2">
                            <div
                              className={`h-full rounded-full ${
                                isWinner ? 'bg-accent' : 'bg-fg3/50'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <p className="mt-3 text-[11px] leading-relaxed text-fg3">
                네이버 스포츠가 공식 WAR 를 제공하는 {data.warFromYear}~{data.toYear} 시즌({data.toYear - data.warFromYear + 1}시즌) 동안 {data.shortName} 소속으로 뛴 선수들의 단일 시즌 최고 WAR 기록을 포지션별로 중복 없이 선발했습니다.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* 3. 구단별 연도별 팀 WAR(타자·투수 합산) & 역대 KBO 팀 시즌 WAR 종합 순위 */}
      {data.warReport && (
        <TeamWarSection
          report={data.warReport}
          activeYear={activeYear}
          onSelectYear={onSelectYear}
        />
      )}
    </div>
  );
};
