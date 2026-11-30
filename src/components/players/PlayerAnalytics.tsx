'use client';

import React, { useMemo, useState } from 'react';
import {
  CareerBattingSeason,
  CareerPitchingSeason,
  PlayerCareer,
  PlayerSeasonPercentileReport,
} from '@/types/player-career';
import type { PitcherScoutingReport } from '@/lib/pitcher-repertoire';

type CurveMetricKey = 'WAR' | 'PLUS' | 'PRIMARY';

interface CurvePoint {
  year: number;
  teamShortName: string;
  value: number;
  displayValue: string;
  subLabel: string;
}

const rate = (n: number) => n.toFixed(3).replace(/^0/, '');

export const PlayerPercentileCard: React.FC<{
  report: PlayerSeasonPercentileReport;
  playerName: string;
}> = ({ report, playerName }) => {
  return (
    <section
      aria-label={`${playerName} ${report.year} 시즌 리그 백분위 스카우팅 리포트`}
      className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hair pb-3.5">
        <div>
          <span className="text-xs font-semibold text-accent">
            {report.year} 시즌 리그 백분위 (Percentile Rankings)
          </span>
          <h2 className="mt-0.5 text-[16.5px] font-bold tracking-[-0.025em] text-fg">
            리그 동료 선수 대비 상위 % 위치
          </h2>
        </div>
        <span className="rounded-chip bg-surface2 px-2.5 py-1 text-[11px] font-medium text-fg3">
          {report.qualificationNote}
        </span>
      </div>

      <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
        {report.metrics.map((m) => {
          const isElite = m.percentile >= 80;
          const isAboveAvg = m.percentile >= 50 && m.percentile < 80;
          const topPercent = Math.max(1, 100 - m.percentile);

          return (
            <div
              key={m.key}
              className="rounded-control border border-line bg-surface2/40 px-3.5 py-3"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-fg">{m.label}</span>
                <div className="flex items-center gap-1.5">
                  <span className="tnum font-bold text-fg">{m.valueLabel}</span>
                  <span className="tnum text-[11px] text-fg3">
                    ({m.rank}위/{m.totalPool}명)
                  </span>
                </div>
              </div>

              {/* 게이지 바 + 백분위 배지 */}
              <div className="mt-2 flex items-center gap-2.5">
                <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-surface">
                  {/* 50% 평균 기준선 */}
                  <div
                    className="absolute inset-y-0 left-1/2 w-[1.5px] bg-fg3/35"
                    aria-hidden="true"
                  />
                  <div
                    className={`h-full rounded-full transition-all ${
                      isElite
                        ? 'bg-accent'
                        : isAboveAvg
                          ? 'bg-accent/70'
                          : 'bg-fg3/55'
                    }`}
                    style={{ width: `${m.percentile}%` }}
                  />
                </div>

                <span
                  className={`tnum flex h-6 w-14 shrink-0 items-center justify-center rounded-chip text-[11px] font-bold ${
                    isElite
                      ? 'bg-accent text-white'
                      : isAboveAvg
                        ? 'bg-accent-soft text-accent'
                        : 'bg-surface text-fg3'
                  }`}
                >
                  상위 {topPercent}%
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-2xs text-fg3">
        <span>가운데 세로선은 리그 중앙값(50%)입니다. 오른쪽으로 갈수록 리그 최정상(상위 1%)에 해당합니다.</span>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-accent" /> 상위 20% 이내 (엘리트)
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-accent/70" /> 평균 이상
          </span>
        </div>
      </div>
    </section>
  );
};

export const PlayerAgingCurveCard: React.FC<{ player: PlayerCareer }> = ({ player }) => {
  const isPitcher = player.pitching.length > player.batting.length;
  const [metric, setMetric] = useState<CurveMetricKey>('WAR');

  const points: CurvePoint[] = useMemo(() => {
    if (isPitcher) {
      return player.pitching
        .map((r: CareerPitchingSeason): CurvePoint | null => {
          if (metric === 'WAR') {
            if (r.war === null) return null;
            return {
              year: r.year,
              teamShortName: r.teamShortName,
              value: r.war,
              displayValue: r.war.toFixed(2),
              subLabel: `${r.wins}승 ${r.losses}패 · ERA ${r.era.toFixed(2)}`,
            };
          }
          if (metric === 'PLUS') {
            if (r.eraPlus === null) return null;
            return {
              year: r.year,
              teamShortName: r.teamShortName,
              value: Math.round(r.eraPlus),
              displayValue: `${Math.round(r.eraPlus)}`,
              subLabel: `ERA ${r.era.toFixed(2)} · ${r.innings}이닝`,
            };
          }
          return {
            year: r.year,
            teamShortName: r.teamShortName,
            value: Number(r.era.toFixed(2)),
            displayValue: r.era.toFixed(2),
            subLabel: `${r.innings}이닝 · ${r.strikeouts}K`,
          };
        })
        .filter((p): p is CurvePoint => p !== null);
    }

    return player.batting
      .map((r: CareerBattingSeason): CurvePoint | null => {
        if (metric === 'WAR') {
          if (r.war === null) return null;
          return {
            year: r.year,
            teamShortName: r.teamShortName,
            value: r.war,
            displayValue: r.war.toFixed(2),
            subLabel: `타율 ${rate(r.avg)} · ${r.homeRuns}홈런`,
          };
        }
        if (metric === 'PLUS') {
          if (r.opsPlus === null) return null;
          return {
            year: r.year,
            teamShortName: r.teamShortName,
            value: Math.round(r.opsPlus),
            displayValue: `${Math.round(r.opsPlus)}`,
            subLabel: `OPS ${rate(r.ops)} · ${r.homeRuns}홈런`,
          };
        }
        return {
          year: r.year,
          teamShortName: r.teamShortName,
          value: Number(r.ops.toFixed(3)),
          displayValue: rate(r.ops),
          subLabel: `타율 ${rate(r.avg)} · ${r.rbi}타점`,
        };
      })
      .filter((p): p is CurvePoint => p !== null);
  }, [isPitcher, metric, player.batting, player.pitching]);

  // 만약 WAR이 하나도 없는 과거 은퇴 선수면 자동으로 PLUS(ERA+/OPS+)로 폴백
  const activePoints = useMemo(() => {
    if (points.length > 0) return points;
    if (metric === 'WAR') {
      return isPitcher
        ? player.pitching
            .filter((r) => r.eraPlus !== null)
            .map((r) => ({
              year: r.year,
              teamShortName: r.teamShortName,
              value: Math.round(r.eraPlus!),
              displayValue: `${Math.round(r.eraPlus!)}`,
              subLabel: `ERA ${r.era.toFixed(2)}`,
            }))
        : player.batting
            .filter((r) => r.opsPlus !== null)
            .map((r) => ({
              year: r.year,
              teamShortName: r.teamShortName,
              value: Math.round(r.opsPlus!),
              displayValue: `${Math.round(r.opsPlus!)}`,
              subLabel: `OPS ${rate(r.ops)}`,
            }));
    }
    return points;
  }, [isPitcher, metric, player.batting, player.pitching, points]);

  if (activePoints.length < 2) return null;

  const values = activePoints.map((p) => p.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const baseline = metric === 'PLUS' ? 100 : metric === 'WAR' ? 0 : null;

  const minVal = baseline !== null ? Math.min(rawMin, baseline) : rawMin;
  const maxVal = baseline !== null ? Math.max(rawMax, baseline) : rawMax;
  const span = Math.max(0.01, maxVal - minVal);

  // ERA는 낮을수록 위쪽에 표시
  const invertY = isPitcher && metric === 'PRIMARY';

  const W = 760;
  const H = 230;
  const PAD_X = 48;
  const PAD_TOP = 28;
  const PAD_BOTTOM = 42;
  const plotW = W - PAD_X * 2;
  const plotH = H - PAD_TOP - PAD_BOTTOM;

  const toX = (idx: number) =>
    activePoints.length === 1
      ? W / 2
      : PAD_X + (idx / (activePoints.length - 1)) * plotW;

  const toY = (val: number) => {
    const ratio = (val - minVal) / span;
    const norm = invertY ? 1 - ratio : ratio;
    return PAD_TOP + (1 - norm) * plotH;
  };

  const coords = activePoints.map((pt, idx) => ({
    ...pt,
    x: toX(idx),
    y: toY(pt.value),
  }));

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(PAD_TOP + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(PAD_TOP + plotH).toFixed(1)} Z`;

  const peakPoint = [...coords].sort((a, b) =>
    invertY ? a.value - b.value : b.value - a.value,
  )[0];
  const baselineY = baseline !== null ? toY(baseline) : null;

  const tabs: Array<{ key: CurveMetricKey; label: string }> = isPitcher
    ? [
        { key: 'WAR', label: '연도별 WAR' },
        { key: 'PLUS', label: '시대 보정 ERA+' },
        { key: 'PRIMARY', label: '평균자책점 (ERA)' },
      ]
    : [
        { key: 'WAR', label: '연도별 WAR' },
        { key: 'PLUS', label: '시대 보정 OPS+' },
        { key: 'PRIMARY', label: 'OPS (출루+장타)' },
      ];

  return (
    <section
      aria-label={`${player.name} 연도별 커리어 성장 곡선`}
      className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hair pb-3.5">
        <div>
          <span className="text-xs font-semibold text-accent">커리어 에이징 커브 (Career Trajectory)</span>
          <h2 className="mt-0.5 text-[16.5px] font-bold tracking-[-0.025em] text-fg">
            시즌별 성적 추이 & 커리어 하이 ({peakPoint.year} 시즌 {peakPoint.displayValue})
          </h2>
        </div>

        <div className="flex gap-1 rounded-control bg-track p-[3px]">
          {tabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setMetric(t.key)}
              className={`rounded-chip px-3 py-1 text-xs transition-colors ${
                metric === t.key
                  ? 'bg-thumb font-bold text-fg shadow-thumb'
                  : 'font-medium text-fg2 hover:text-fg'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <div className="min-w-[600px]">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full overflow-visible"
            role="img"
            aria-label={`${player.name} 연도별 성적 추이 그래프`}
          >
            <defs>
              <linearGradient id="careerCurveArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgb(var(--c-accent) / 0.25)" />
                <stop offset="100%" stopColor="rgb(var(--c-accent) / 0.01)" />
              </linearGradient>
            </defs>

            {/* 배경 가로 격자선 */}
            {[0, 0.5, 1].map((step) => {
              const y = PAD_TOP + step * plotH;
              return (
                <line
                  key={step}
                  x1={PAD_X}
                  y1={y}
                  x2={W - PAD_X}
                  y2={y}
                  stroke="rgb(var(--c-line) / 0.65)"
                  strokeWidth="1"
                />
              );
            })}

            {/* 기준선 (WAR 0.0 또는 ERA+/OPS+ 100 리그 평균) */}
            {baselineY !== null && (
              <g>
                <line
                  x1={PAD_X}
                  y1={baselineY}
                  x2={W - PAD_X}
                  y2={baselineY}
                  stroke="rgb(var(--c-accent) / 0.45)"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                <text
                  x={W - PAD_X - 4}
                  y={baselineY - 5}
                  textAnchor="end"
                  className="fill-fg3 text-[10px] font-semibold"
                >
                  {metric === 'PLUS' ? '리그 평균 (100)' : '대체 수준 (0.0)'}
                </text>
              </g>
            )}

            {/* 영역 및 꺾은선 */}
            <path d={areaPath} fill="url(#careerCurveArea)" />
            <path
              d={linePath}
              fill="none"
              stroke="rgb(var(--c-accent))"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* 연도별 데이터 포인트 및 라벨 */}
            {coords.map((pt) => {
              const isPeak = pt.year === peakPoint.year;
              return (
                <g key={pt.year}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isPeak ? 5.5 : 4}
                    fill={isPeak ? 'rgb(var(--c-accent))' : 'rgb(var(--c-surface))'}
                    stroke="rgb(var(--c-accent))"
                    strokeWidth="2.5"
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 10}
                    textAnchor="middle"
                    className={`tnum text-[11px] ${
                      isPeak ? 'fill-accent font-bold' : 'fill-fg font-semibold'
                    }`}
                  >
                    {pt.displayValue}
                  </text>
                  <text
                    x={pt.x}
                    y={H - 18}
                    textAnchor="middle"
                    className="tnum fill-fg2 text-[11px] font-semibold"
                  >
                    {String(pt.year).slice(2)}년
                  </text>
                  <text
                    x={pt.x}
                    y={H - 5}
                    textAnchor="middle"
                    className="fill-fg3 text-[9.5px]"
                  >
                    {pt.teamShortName}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <p className="mt-2 text-2xs text-fg3">
        {metric === 'WAR'
          ? 'WAR 은 2017년 이후 시즌부터 제공됩니다. 커리어 전체(2007~2026) 흐름을 보려면 우측의 시대 보정(ERA+ / OPS+) 탭을 선택하세요.'
          : metric === 'PLUS'
            ? 'ERA+ 와 OPS+ 는 해당 시즌의 리그 평균을 100 으로 둔 시대 보정 지표입니다. 100 보다 높을수록 리그 평균을 웃도는 성적입니다.'
            : isPitcher
              ? '평균자책점(ERA)은 낮을수록 우수하므로 그래프 위쪽에 위치할수록 좋은 성적입니다.'
              : '연도별 OPS(출루율 + 장타율) 추이입니다.'}
      </p>
    </section>
  );
};

export const PitcherRepertoireCard: React.FC<{ report: PitcherScoutingReport }> = ({
  report,
}) => {
  const MIN_SPEED = 105;
  const MAX_SPEED = 158;
  const speedPct = (s: number) =>
    Math.max(4, Math.min(96, ((s - MIN_SPEED) / (MAX_SPEED - MIN_SPEED)) * 100));

  const catBadge = (cat: string) => {
    if (cat === 'FASTBALL') return { label: '패스트볼', cls: 'bg-accent text-white' };
    if (cat === 'BREAKING') return { label: '브레이킹', cls: 'bg-accent-soft text-accent' };
    return { label: '오프스피드', cls: 'bg-surface text-fg2' };
  };

  return (
    <section
      aria-label={`${report.name} 구종 레퍼토리 및 평균 구속 스카우팅 리포트`}
      className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hair pb-3.5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-accent">
              구종 레퍼토리 & 구속 스카우팅 리포트 (Pitch Arsenal & Velocity)
            </span>
            {report.hitType && (
              <span className="rounded-chip bg-surface2 px-2 py-0.5 text-[11px] font-semibold text-fg2">
                {report.hitType}
              </span>
            )}
          </div>
          <h2 className="mt-1 text-[16.5px] font-bold tracking-[-0.025em] text-fg">
            {report.arsenalStyle} · 주무기 {report.primaryPitch.label.split(' ')[0]} (
            {report.primaryPitch.rate}% · {report.primaryPitch.speed}km/h)
          </h2>
        </div>

        <span className="rounded-chip bg-surface2 px-2.5 py-1 text-[11px] font-medium text-fg3">
          네이버 스포츠 공식 PTS 구종·구속 데이터
        </span>
      </div>

      {/* 상단 4대 핵심 구종·구속 요약 메트릭 */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-control border border-line bg-surface2/45 p-3">
          <p className="text-[11px] font-semibold text-fg3">최고 평균 구속 구종</p>
          <p className="tnum mt-1 text-[17px] font-extrabold text-accent">
            {report.maxAvgSpeed}km/h
          </p>
          <p className="mt-0.5 text-[11px] text-fg2">
            {report.pitches.find((p) => p.speed === report.maxAvgSpeed)?.label}
          </p>
        </div>

        <div className="rounded-control border border-line bg-surface2/45 p-3">
          <p className="text-[11px] font-semibold text-fg3">구속 완급 편차 (Tunnel Diff)</p>
          <p className="tnum mt-1 text-[17px] font-extrabold text-fg">
            {report.speedTunnelDifferential}km/h
          </p>
          <p className="tnum mt-0.5 text-[11px] text-fg2">
            {report.minAvgSpeed}~{report.maxAvgSpeed}km/h 대역
          </p>
        </div>

        <div className="rounded-control border border-line bg-surface2/45 p-3">
          <p className="text-[11px] font-semibold text-fg3">패스트볼 계열 비중</p>
          <p className="tnum mt-1 text-[17px] font-extrabold text-fg">
            {report.fastballShare.toFixed(1)}%
          </p>
          <p className="mt-0.5 text-[11px] text-fg2">직구 · 투심 · 커터 합산</p>
        </div>

        <div className="rounded-control border border-line bg-surface2/45 p-3">
          <p className="text-[11px] font-semibold text-fg3">변화구 · 결정구 비중</p>
          <p className="tnum mt-1 text-[17px] font-extrabold text-fg">
            {(report.breakingShare + report.offspeedShare).toFixed(1)}%
          </p>
          <p className="tnum mt-0.5 text-[11px] text-fg2">
            브레이킹 {report.breakingShare.toFixed(1)}% · 오프스피드 {report.offspeedShare.toFixed(1)}%
          </p>
        </div>
      </div>

      {/* 구종 누적 비율 스택 바 */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-fg2">전체 투구 레퍼토리 구성비</span>
          <span className="tnum text-[11px] text-fg3">구사율 상위 {report.pitches.length}개 구종</span>
        </div>
        <div className="mt-1.5 flex h-3.5 w-full overflow-hidden rounded-full bg-surface2 p-0.5">
          {report.pitches.map((pitch, idx) => {
            const opacities = ['bg-accent', 'bg-accent/75', 'bg-accent/55', 'bg-fg3/65', 'bg-fg3/45'];
            return (
              <div
                key={pitch.type}
                style={{ width: `${pitch.rate}%` }}
                title={`${pitch.label}: ${pitch.rate}% (${pitch.speed}km/h)`}
                className={`h-full first:rounded-l-full last:rounded-r-full ${
                  opacities[idx] ?? 'bg-fg3/35'
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* 구종별 구사율 바 + 구속 스펙트럼(105~158km/h) */}
      <div className="mt-4 space-y-2.5">
        {report.pitches.map((pitch, idx) => {
          const badge = catBadge(pitch.category);
          const pos = speedPct(pitch.speed);
          return (
            <div
              key={pitch.type}
              className="grid grid-cols-1 items-center gap-2.5 rounded-control border border-line bg-surface2/35 px-3.5 py-2.5 sm:grid-cols-12"
            >
              {/* 구종명 & 계열 */}
              <div className="flex items-center gap-2 sm:col-span-4">
                <span className="tnum flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface text-[11px] font-bold text-fg2">
                  {idx + 1}
                </span>
                <span className="truncate text-[13px] font-bold text-fg">{pitch.label}</span>
                <span
                  className={`shrink-0 rounded-chip px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}
                >
                  {badge.label}
                </span>
              </div>

              {/* 구사율 게이지 */}
              <div className="flex items-center gap-2.5 sm:col-span-4">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${Math.min(100, pitch.rate * 1.4)}%` }}
                  />
                </div>
                <span className="tnum w-12 text-right text-xs font-bold text-fg">
                  {pitch.rate.toFixed(1)}%
                </span>
              </div>

              {/* 구속 스펙트럼 마커 */}
              <div className="flex items-center gap-2.5 sm:col-span-4">
                <div className="relative h-2 flex-1 rounded-full bg-surface">
                  <div
                    className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-accent shadow-sm"
                    style={{ left: `${pos}%` }}
                  />
                </div>
                <span className="tnum w-16 text-right text-xs font-extrabold text-accent">
                  {pitch.speed}km/h
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-3 text-2xs text-fg3">
        구속 스펙트럼 바는 105km/h(왼쪽)부터 158km/h(오른쪽) 구간에서 각 구종의 평균 구속 위치를 보여줍니다. 패스트볼과 오프스피드 구종 간 간격이 넓을수록 타자의 타이밍을 뺏는 완급조절 효과가 큽니다.
      </p>
    </section>
  );
};
