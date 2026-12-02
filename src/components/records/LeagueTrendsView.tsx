'use client';

import React, { useMemo, useState } from 'react';
import {
  LeagueEnvironmentLabel,
  LeagueSeasonTrend,
  LeagueTrendsReport,
} from '@/lib/league-trends';

type MetricKey =
  | 'runsPerGame'
  | 'ops'
  | 'era'
  | 'hrPerGame'
  | 'strikeoutsPerGame'
  | 'stealsPerGame'
  | 'paritySpread';

interface MetricMeta {
  key: MetricKey;
  label: string;
  shortLabel: string;
  unit: string;
  description: string;
  format: (v: number) => string;
}

const rate = (n: number) => n.toFixed(3).replace(/^0/, '');

const METRICS: readonly MetricMeta[] = [
  {
    key: 'runsPerGame',
    label: '경기당 득점 (R/G)',
    shortLabel: '득점/G',
    unit: '점',
    description: '한 경기에서 양 팀이 합산해 뽑아낸 평균 득점입니다. 2014~2018년 11점대 타고투저와 2019년 공인구 반발계수 하향 직후의 급락(-2.01점)이 뚜렷하게 드러납니다.',
    format: (v) => v.toFixed(2),
  },
  {
    key: 'ops',
    label: '리그 평균 OPS',
    shortLabel: 'OPS',
    unit: '',
    description: '리그 전체 팀 평균 OPS(출루율+장타율) 추이입니다. 2014·2016·2018년 .800을 돌파했던 OPS가 2019년 .721로 꺾이며 시대 보정(OPS+)의 필요성을 보여줍니다.',
    format: (v) => rate(v),
  },
  {
    key: 'era',
    label: '리그 평균자책 (ERA)',
    shortLabel: 'ERA',
    unit: '',
    description: '리그 전체 팀 평균자책점 추이입니다. 같은 ERA 3.80이라도 2012년(리그 3.82)에는 평균 수준이지만 2014년(리그 5.22)에는 리그 최정상급 에이스 성적입니다.',
    format: (v) => v.toFixed(2),
  },
  {
    key: 'hrPerGame',
    label: '경기당 홈런 (HR/G)',
    shortLabel: '홈런/G',
    unit: '개',
    description: '한 경기당 양 팀 합산 홈런 수입니다. 2018년 2.44개로 역대 정점을 찍은 뒤 2019년 공인구 변경과 함께 1.41개(-42%)로 급감했습니다.',
    format: (v) => v.toFixed(2),
  },
  {
    key: 'strikeoutsPerGame',
    label: '경기당 탈삼진 (K/G)',
    shortLabel: '탈삼진/G',
    unit: 'K',
    description: '한 경기당 양 팀 투수 합산 탈삼진입니다. 2008년 11.45K에서 2024년 ABS 도입 이후 15.04K → 15.31K → 15.35K로 3년 연속 역대 최고치를 경신했습니다.',
    format: (v) => v.toFixed(2),
  },
  {
    key: 'stealsPerGame',
    label: '경기당 도루 (SB/G)',
    shortLabel: '도루/G',
    unit: '개',
    description: '한 경기당 양 팀 합산 도루 수입니다. 2008~2013년 경기당 2개에 육박했던 기동력 야구에서 홈런 중심 야구로 전환된 흐름을 보여줍니다.',
    format: (v) => v.toFixed(2),
  },
  {
    key: 'paritySpread',
    label: '1위-최하위 승률 격차',
    shortLabel: '승률 격차',
    unit: '',
    description: '정규시즌 1위와 최하위 팀의 승률 차이입니다. 수치가 낮을수록 구단 간 전력 차가 좁은 평준화 시즌임을 뜻합니다.',
    format: (v) => rate(v),
  },
];

function envBadgeClass(env: LeagueEnvironmentLabel): string {
  switch (env) {
    case '극심한 타고투저':
      return 'bg-accent text-white';
    case '타고투저':
      return 'bg-accent-soft text-accent';
    case '투고타저':
      return 'bg-surface2 text-fg font-bold border border-line';
    default:
      return 'bg-surface2 text-fg2';
  }
}

export const LeagueTrendsView: React.FC<{
  data: LeagueTrendsReport;
  activeYear?: number;
  onJumpToYear?: (year: number) => void;
}> = ({ data, activeYear, onJumpToYear }) => {
  const [metricKey, setMetricKey] = useState<MetricKey>('runsPerGame');
  const [selectedYear, setSelectedYear] = useState<number>(
    activeYear && data.seasons.some((s) => s.year === activeYear)
      ? activeYear
      : data.toYear,
  );

  const metric = METRICS.find((m) => m.key === metricKey) ?? METRICS[0];
  const seasons = data.seasons;

  const focusedSeason: LeagueSeasonTrend =
    seasons.find((s) => s.year === selectedYear) ?? seasons[seasons.length - 1];

  const { coords, linePath, areaPath, meanVal, meanY, minYVal, maxYVal, bandCoords } =
    useMemo(() => {
      const W = 880;
      const H = 290;
      const PAD_L = 54;
      const PAD_R = 26;
      const PAD_T = 36;
      const PAD_B = 42;
      const plotW = W - PAD_L - PAD_R;
      const plotH = H - PAD_T - PAD_B;

      const vals = seasons.map((s) => s[metricKey]);
      const rawMin = Math.min(...vals);
      const rawMax = Math.max(...vals);
      const padSpan = Math.max(0.01, (rawMax - rawMin) * 0.16);
      const minV = rawMin - padSpan;
      const maxV = rawMax + padSpan;
      const span = Math.max(0.001, maxV - minV);

      const xForIndex = (idx: number) =>
        seasons.length <= 1
          ? PAD_L + plotW / 2
          : PAD_L + (idx / (seasons.length - 1)) * plotW;
      const yForVal = (val: number) => PAD_T + (1 - (val - minV) / span) * plotH;

      const pts = seasons.map((s, idx) => ({
        season: s,
        x: xForIndex(idx),
        y: yForVal(s[metricKey]),
        val: s[metricKey],
      }));

      const lPath = pts
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ');
      const aPath =
        pts.length > 0
          ? `${lPath} L ${pts[pts.length - 1].x.toFixed(1)} ${(PAD_T + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(PAD_T + plotH).toFixed(1)} Z`
          : '';

      const avgV = vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length);

      // 시대 구간 음영 밴드 좌표 계산
      const findIdx = (y: number) => seasons.findIndex((s) => s.year === y);
      const stepX = seasons.length > 1 ? plotW / (seasons.length - 1) : 0;
      const bands = [
        { from: 2014, to: 2018, label: '타고투저 (14~18)', tone: 'accent' as const },
        { from: 2019, to: 2023, label: '공인구 하향 (19~23)', tone: 'muted' as const },
        { from: 2024, to: 2026, label: 'ABS 시대 (24~26)', tone: 'accent' as const },
      ]
        .map((b) => {
          const i1 = findIdx(b.from);
          const i2 = findIdx(b.to);
          if (i1 < 0 || i2 < 0) return null;
          const x1 = Math.max(PAD_L, xForIndex(i1) - stepX * 0.45);
          const x2 = Math.min(W - PAD_R, xForIndex(i2) + stepX * 0.45);
          return { ...b, x1, width: Math.max(8, x2 - x1) };
        })
        .filter((b): b is NonNullable<typeof b> => b !== null);

      return {
        coords: pts,
        linePath: lPath,
        areaPath: aPath,
        meanVal: avgV,
        meanY: yForVal(avgV),
        minYVal: minV,
        maxYVal: maxV,
        bandCoords: bands,
      };
    }, [seasons, metricKey]);

  const W = 880;
  const H = 290;
  const PAD_L = 54;
  const PAD_R = 26;
  const PAD_T = 36;
  const PAD_B = 42;
  const plotH = H - PAD_T - PAD_B;

  return (
    <div className="flex flex-col gap-5 pt-2">
      {/* 상단: 4대 시대별 평균 비교 카드 */}
      <div className="rounded-control border border-line bg-surface2/40 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold text-accent">
              KBO {data.fromYear}~{data.toYear} 시대 변천사 ({data.seasons.length}개 시즌 실측 집계)
            </span>
            <h3 className="mt-0.5 text-[16.5px] font-bold tracking-[-0.025em] text-fg">
              타고투저 · 공인구 반발계수 하향 · ABS 도입 전후 리그 지표 변화
            </h3>
          </div>
          <span className="rounded-chip bg-surface px-2.5 py-1 text-[11px] font-semibold text-fg3">
            구단 공식 정규시즌 누적 기록 기준
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {data.eras.map((era, idx) => {
            const prev = idx > 0 ? data.eras[idx - 1] : null;
            const rpgDelta = prev
              ? Number((era.avgRunsPerGame - prev.avgRunsPerGame).toFixed(2))
              : null;
            const kDelta = prev
              ? Number((era.avgStrikeoutsPerGame - prev.avgStrikeoutsPerGame).toFixed(2))
              : null;
            const isLatest = era.id === 'ABS_ERA';

            return (
              <div
                key={era.id}
                className={`flex flex-col justify-between rounded-control border bg-surface p-3.5 ${
                  isLatest ? 'border-accent shadow-card' : 'border-line'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`rounded-chip px-2 py-0.5 text-[10.5px] font-bold ${
                        isLatest
                          ? 'bg-accent text-white'
                          : 'bg-surface2 text-fg2'
                      }`}
                    >
                      {era.periodLabel}
                    </span>
                    <span className="text-[10.5px] text-fg3">{era.seasonCount}시즌 평균</span>
                  </div>
                  <h4 className="mt-2 text-[14px] font-bold tracking-[-0.02em] text-fg">
                    {era.title}
                  </h4>
                  <p className="mt-1 text-[11px] leading-relaxed text-fg3">{era.description}</p>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-1.5 border-t border-hair pt-2.5 text-xs">
                  <div className="rounded bg-surface2/60 px-2 py-1.5">
                    <p className="text-[10px] text-fg3">경기당 득점</p>
                    <p className="tnum text-[13.5px] font-bold text-fg">
                      {era.avgRunsPerGame.toFixed(2)}점
                    </p>
                    {rpgDelta !== null && (
                      <p
                        className={`tnum text-[10px] font-semibold ${
                          rpgDelta > 0 ? 'text-accent' : 'text-fg3'
                        }`}
                      >
                        직전 대비 {rpgDelta > 0 ? `+${rpgDelta.toFixed(2)}` : rpgDelta.toFixed(2)}
                      </p>
                    )}
                  </div>
                  <div className="rounded bg-surface2/60 px-2 py-1.5">
                    <p className="text-[10px] text-fg3">경기당 홈런</p>
                    <p className="tnum text-[13.5px] font-bold text-fg">
                      {era.avgHrPerGame.toFixed(2)}개
                    </p>
                    <p className="tnum text-[10px] text-fg3">OPS {rate(era.avgOps)}</p>
                  </div>
                  <div className="rounded bg-surface2/60 px-2 py-1.5">
                    <p className="text-[10px] text-fg3">리그 평균 ERA</p>
                    <p className="tnum text-[13.5px] font-bold text-fg">
                      {era.avgEra.toFixed(2)}
                    </p>
                    <p className="tnum text-[10px] text-fg3">도루 {era.avgStealsPerGame.toFixed(2)}/G</p>
                  </div>
                  <div className="rounded bg-surface2/60 px-2 py-1.5">
                    <p className="text-[10px] text-fg3">경기당 탈삼진</p>
                    <p className="tnum text-[13.5px] font-bold text-accent">
                      {era.avgStrikeoutsPerGame.toFixed(2)}K
                    </p>
                    {kDelta !== null && (
                      <p
                        className={`tnum text-[10px] font-semibold ${
                          kDelta > 0 ? 'text-accent' : 'text-fg3'
                        }`}
                      >
                        직전 대비 {kDelta > 0 ? `+${kDelta.toFixed(2)}` : kDelta.toFixed(2)}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 중단: 인터랙티브 19개년 추이 SVG 차트 + 선택 연도 상세 */}
      <div className="rounded-control border border-line bg-surface2/30 p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-accent">
              19개년 리그 지표 추이 그래프 ({data.fromYear}~{data.toYear})
            </span>
            <h3 className="mt-0.5 text-[16px] font-bold tracking-[-0.025em] text-fg">
              {metric.label} 연도별 변동 & 주요 변곡점
            </h3>
            <p className="mt-0.5 text-xs text-fg2">{metric.description}</p>
          </div>
        </div>

        {/* 지표 전환 버튼 */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {METRICS.map((m) => {
            const active = m.key === metricKey;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => setMetricKey(m.key)}
                className={`rounded-chip border px-3 py-1 text-xs transition-colors ${
                  active
                    ? 'border-accent bg-accent font-bold text-white'
                    : 'border-line bg-surface font-medium text-fg2 hover:border-accent/40 hover:text-fg'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* SVG 차트 */}
        <div className="mt-4 overflow-x-auto rounded-control border border-line bg-surface p-3">
          <div className="min-w-[700px]">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="h-auto w-full overflow-visible"
              role="img"
              aria-label={`KBO ${data.fromYear}~${data.toYear} ${metric.label} 추이 그래프`}
            >
              <defs>
                <linearGradient id="leagueTrendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgb(var(--c-accent) / 0.22)" />
                  <stop offset="100%" stopColor="rgb(var(--c-accent) / 0.01)" />
                </linearGradient>
              </defs>

              {/* 시대 배경 밴드 */}
              {bandCoords.map((b) => (
                <g key={b.label}>
                  <rect
                    x={b.x1}
                    y={PAD_T}
                    width={b.width}
                    height={plotH}
                    rx={4}
                    fill={
                      b.tone === 'accent'
                        ? 'rgb(var(--c-accent) / 0.06)'
                        : 'rgb(var(--c-fg3) / 0.06)'
                    }
                  />
                  <text
                    x={b.x1 + b.width / 2}
                    y={PAD_T - 10}
                    textAnchor="middle"
                    className="fill-fg3 text-[10px] font-semibold"
                  >
                    {b.label}
                  </text>
                </g>
              ))}

              {/* 가로 눈금선 */}
              {[0, 0.5, 1].map((step) => {
                const y = PAD_T + step * plotH;
                const val = maxYVal - step * (maxYVal - minYVal);
                return (
                  <g key={step}>
                    <line
                      x1={PAD_L}
                      y1={y}
                      x2={W - PAD_R}
                      y2={y}
                      stroke="rgb(var(--c-line) / 0.7)"
                      strokeWidth="1"
                    />
                    <text
                      x={PAD_L - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      className="tnum fill-fg3 text-[10px]"
                    >
                      {metric.format(val)}
                    </text>
                  </g>
                );
              })}

              {/* 19년 전체 평균 기준선 */}
              <g>
                <line
                  x1={PAD_L}
                  y1={meanY}
                  x2={W - PAD_R}
                  y2={meanY}
                  stroke="rgb(var(--c-accent) / 0.45)"
                  strokeWidth="1.4"
                  strokeDasharray="4 4"
                />
                <text
                  x={W - PAD_R - 4}
                  y={meanY - 5}
                  textAnchor="end"
                  className="tnum fill-accent text-[10px] font-bold"
                >
                  19년 평균 {metric.format(meanVal)}
                  {metric.unit}
                </text>
              </g>

              {/* 핵심 변곡점 세로선 (2019 공인구 하향 / 2024 ABS 도입) */}
              {coords
                .filter((c) => c.season.year === 2019 || c.season.year === 2024)
                .map((c) => (
                  <line
                    key={`inf-${c.season.year}`}
                    x1={c.x}
                    y1={PAD_T}
                    x2={c.x}
                    y2={PAD_T + plotH}
                    stroke="rgb(var(--c-accent) / 0.38)"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                  />
                ))}

              {/* 영역 & 꺾은선 */}
              <path d={areaPath} fill="url(#leagueTrendGrad)" />
              <path
                d={linePath}
                fill="none"
                stroke="rgb(var(--c-accent))"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* 연도별 포인트 */}
              {coords.map((pt) => {
                const isSelected = pt.season.year === focusedSeason.year;
                const isInflection =
                  pt.season.year === 2012 ||
                  pt.season.year === 2014 ||
                  pt.season.year === 2018 ||
                  pt.season.year === 2019 ||
                  pt.season.year === 2024 ||
                  pt.season.year === 2026;
                return (
                  <g
                    key={pt.season.year}
                    onClick={() => setSelectedYear(pt.season.year)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 6.5 : isInflection ? 4.5 : 3.5}
                      fill={isSelected ? 'rgb(var(--c-accent))' : 'rgb(var(--c-surface))'}
                      stroke="rgb(var(--c-accent))"
                      strokeWidth={isSelected ? '2.5' : '2'}
                    />
                    {(isSelected || isInflection) && (
                      <text
                        x={pt.x}
                        y={pt.y - 10}
                        textAnchor="middle"
                        className={`tnum text-[10.5px] ${
                          isSelected ? 'fill-accent font-extrabold' : 'fill-fg font-semibold'
                        }`}
                      >
                        {metric.format(pt.val)}
                      </text>
                    )}
                    <text
                      x={pt.x}
                      y={H - 16}
                      textAnchor="middle"
                      className={`tnum text-[10.5px] ${
                        isSelected ? 'fill-accent font-bold' : 'fill-fg2 font-medium'
                      }`}
                    >
                      {String(pt.season.year).slice(2)}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* 선택한 연도 상세 요약 바 + 기록실 바로가기 */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-control border border-accent/40 bg-surface px-4 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="tnum text-[16px] font-extrabold text-fg">
              {focusedSeason.year} 시즌
            </span>
            <span
              className={`rounded-chip px-2 py-0.5 text-[11px] font-bold ${envBadgeClass(
                focusedSeason.environment,
              )}`}
            >
              {focusedSeason.environment}
            </span>
            <span className="tnum text-xs text-fg2">
              {focusedSeason.teamCount}구단 · {focusedSeason.leagueGames}경기 · 득점{' '}
              <strong className="text-fg">{focusedSeason.runsPerGame.toFixed(2)}/G</strong> · 홈런{' '}
              <strong className="text-fg">{focusedSeason.hrPerGame.toFixed(2)}/G</strong> · OPS{' '}
              <strong className="text-fg">{rate(focusedSeason.ops)}</strong> · ERA{' '}
              <strong className="text-fg">{focusedSeason.era.toFixed(2)}</strong> · 탈삼진{' '}
              <strong className="text-accent">{focusedSeason.strikeoutsPerGame.toFixed(2)}K/G</strong>
            </span>
          </div>

          {onJumpToYear && (
            <button
              type="button"
              onClick={() => onJumpToYear(focusedSeason.year)}
              className="rounded-chip bg-accent-soft px-3 py-1 text-xs font-bold text-accent transition-opacity hover:opacity-80"
            >
              {focusedSeason.year} 시즌 팀 순위·타이틀 보기 →
            </button>
          )}
        </div>

        {/* 주요 변곡점 5선 */}
        <div className="mt-3.5 grid gap-2 sm:grid-cols-5">
          {data.inflections.map((inf) => {
            const active = inf.year === focusedSeason.year;
            return (
              <button
                key={inf.year}
                type="button"
                onClick={() => setSelectedYear(inf.year)}
                className={`rounded-control border p-2.5 text-left transition-colors ${
                  active
                    ? 'border-accent bg-surface shadow-sm'
                    : 'border-line bg-surface/75 hover:border-accent/40'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="tnum text-xs font-extrabold text-accent">{inf.year}년</span>
                  <span className="rounded-chip bg-surface2 px-1.5 py-0.5 text-[10px] font-semibold text-fg2">
                    {inf.shortLabel}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-fg2">{inf.detail}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 하단: 19개년(2008~2026) 전체 리그 환경 비교표 */}
      <div className="rounded-control border border-line bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <div>
            <span className="text-xs font-semibold text-accent">연도별 리그 환경 아카이브</span>
            <h4 className="mt-0.5 text-[15px] font-bold text-fg">
              {data.fromYear}~{data.toYear} 전 시즌 리그 평균 지표 일람
            </h4>
          </div>
          <span className="text-[11px] text-fg3">
            행을 클릭하면 상단 차트에서 해당 시즌을 강조합니다
          </span>
        </div>

        <div className="custom-scrollbar -mx-1 overflow-x-auto px-1">
          <table className="w-full min-w-[820px] border-collapse text-center text-[12.5px]">
            <thead>
              <tr className="border-b border-hair text-2xs font-semibold text-fg3">
                <th className="pb-2.5 text-left">시즌</th>
                <th className="pb-2.5">구단</th>
                <th className="pb-2.5">투타 환경</th>
                <th className="pb-2.5">득점/G</th>
                <th className="pb-2.5">홈런/G</th>
                <th className="pb-2.5">리그 타율</th>
                <th className="pb-2.5">리그 OPS</th>
                <th className="pb-2.5">리그 ERA</th>
                <th className="pb-2.5">탈삼진/G</th>
                <th className="pb-2.5">도루/G</th>
                <th className="pb-2.5">1-최하위 격차</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hair">
              {[...seasons].reverse().map((s) => {
                const isSelected = s.year === focusedSeason.year;
                return (
                  <tr
                    key={s.year}
                    onClick={() => setSelectedYear(s.year)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-accent-soft/50' : 'hover:bg-surface2/60'
                    }`}
                  >
                    <td className="tnum py-2.5 text-left font-bold text-fg">
                      {s.year}
                      {isSelected && (
                        <span className="ml-1.5 rounded-chip bg-accent px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                          선택
                        </span>
                      )}
                    </td>
                    <td className="tnum py-2.5 text-fg2">{s.teamCount}구단</td>
                    <td className="py-2.5">
                      <span
                        className={`inline-block rounded-chip px-2 py-0.5 text-[10.5px] font-bold ${envBadgeClass(
                          s.environment,
                        )}`}
                      >
                        {s.environment}
                      </span>
                    </td>
                    <td className="tnum py-2.5 font-bold text-fg">{s.runsPerGame.toFixed(2)}</td>
                    <td className="tnum py-2.5 text-fg2">{s.hrPerGame.toFixed(2)}</td>
                    <td className="tnum py-2.5 text-fg2">{rate(s.avg)}</td>
                    <td className="tnum py-2.5 font-semibold text-fg">{rate(s.ops)}</td>
                    <td className="tnum py-2.5 font-semibold text-fg">{s.era.toFixed(2)}</td>
                    <td className="tnum py-2.5 font-bold text-accent">
                      {s.strikeoutsPerGame.toFixed(2)}
                    </td>
                    <td className="tnum py-2.5 text-fg2">{s.stealsPerGame.toFixed(2)}</td>
                    <td className="tnum py-2.5 text-fg2">
                      {rate(s.paritySpread)}
                      <span className="ml-1 text-[10.5px] text-fg3">
                        ({s.topTeamShortName} {rate(s.topWinRate)})
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
