'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  buildDreamTeamSnapshot,
  computeDreamSeriesMatchup,
  DREAM_PRESETS,
  DreamSeriesFormat,
} from '@/lib/series-simulator';
import { findTeam, TEAM_ASSETS, TEAM_CODES, TeamCode } from '@/lib/team-assets';
import { FIRST_SEASON, SeasonRecords, SeasonTeamRecord } from '@/types/season';
import { TeamBadge } from '@/components/ui/TeamBadge';

const FORMAT_OPTIONS: Array<{ value: DreamSeriesFormat; label: string; short: string }> = [
  { value: 'KS_7', label: '한국시리즈 (7전 4선승)', short: '7전 4선승' },
  { value: 'PO_5', label: '플레이오프 · 준PO (5전 3선승)', short: '5전 3선승' },
  { value: 'WC_2', label: '와일드카드 결정전 (1승 어드밴티지)', short: '와일드카드' },
];

const rate = (n: number) => n.toFixed(3).replace(/^0/, '');

function findTeamRow(rows: SeasonTeamRecord[], code: TeamCode): SeasonTeamRecord | null {
  return (
    rows.find((r) => findTeam(r.teamCode, r.teamName, r.shortName)?.code === code) ?? null
  );
}

export const DreamMatchSimulator: React.FC = () => {
  const latestSeason = new Date().getFullYear();
  const years = useMemo(
    () => Array.from({ length: latestSeason - FIRST_SEASON + 1 }, (_, i) => latestSeason - i),
    [latestSeason],
  );

  const [yearA, setYearA] = useState<number>(2026);
  const [teamACode, setTeamACode] = useState<TeamCode>('SAMSUNG');
  const [yearB, setYearB] = useState<number>(2024);
  const [teamBCode, setTeamBCode] = useState<TeamCode>('KIA');
  const [format, setFormat] = useState<DreamSeriesFormat>('KS_7');
  const [seedMode, setSeedMode] = useState<'AUTO' | 'A' | 'B'>('AUTO');

  const [cache, setCache] = useState<Record<number, SeasonTeamRecord[]>>({});
  const [loadingYears, setLoadingYears] = useState<Record<number, boolean>>({});

  useEffect(() => {
    const needed = [yearA, yearB].filter((y) => !cache[y] && !loadingYears[y]);
    if (needed.length === 0) return;

    const uniqueYears = [...new Set(needed)];
    setLoadingYears((prev) => {
      const next = { ...prev };
      uniqueYears.forEach((y) => {
        next[y] = true;
      });
      return next;
    });

    uniqueYears.forEach((y) => {
      fetch(`/api/seasons/${y}`)
        .then((res) => res.json())
        .then((json) => {
          if (json.success && json.data?.teams) {
            const data = json.data as SeasonRecords;
            setCache((prev) => ({ ...prev, [y]: data.teams }));
          }
        })
        .catch(() => {
          // ignore
        })
        .finally(() => {
          setLoadingYears((prev) => ({ ...prev, [y]: false }));
        });
    });
  }, [yearA, yearB, cache, loadingYears]);

  const rowsA = cache[yearA];
  const rowsB = cache[yearB];

  // 해당 연도에 존재하지 않던 구단(예: 2012년 KT/NC)을 고른 경우 해당 연도 1위 팀으로 자동 보정
  useEffect(() => {
    if (!rowsA || rowsA.length === 0) return;
    if (!findTeamRow(rowsA, teamACode)) {
      const firstCode = findTeam(rowsA[0].teamCode, rowsA[0].teamName)?.code;
      if (firstCode) setTeamACode(firstCode);
    }
  }, [rowsA, teamACode]);

  useEffect(() => {
    if (!rowsB || rowsB.length === 0) return;
    if (!findTeamRow(rowsB, teamBCode)) {
      const firstCode = findTeam(rowsB[0].teamCode, rowsB[0].teamName)?.code;
      if (firstCode) setTeamBCode(firstCode);
    }
  }, [rowsB, teamBCode]);

  const availableTeamsA: TeamCode[] = useMemo(() => {
    if (!rowsA) return [...TEAM_CODES];
    const codes = rowsA
      .map((r) => findTeam(r.teamCode, r.teamName, r.shortName)?.code)
      .filter((c): c is TeamCode => Boolean(c));
    return codes.length > 0 ? codes : [...TEAM_CODES];
  }, [rowsA]);

  const availableTeamsB: TeamCode[] = useMemo(() => {
    if (!rowsB) return [...TEAM_CODES];
    const codes = rowsB
      .map((r) => findTeam(r.teamCode, r.teamName, r.shortName)?.code)
      .filter((c): c is TeamCode => Boolean(c));
    return codes.length > 0 ? codes : [...TEAM_CODES];
  }, [rowsB]);

  const matchup = useMemo(() => {
    if (!rowsA || !rowsB) return null;
    const rowA = findTeamRow(rowsA, teamACode);
    const rowB = findTeamRow(rowsB, teamBCode);
    if (!rowA || !rowB) return null;

    const snapA = buildDreamTeamSnapshot(yearA, teamACode, rowA);
    const snapB = buildDreamTeamSnapshot(yearB, teamBCode, rowB);
    const override = seedMode === 'AUTO' ? undefined : seedMode;
    return computeDreamSeriesMatchup(snapA, snapB, format, override);
  }, [rowsA, rowsB, yearA, teamACode, yearB, teamBCode, format, seedMode]);

  const applyPreset = (preset: (typeof DREAM_PRESETS)[number]) => {
    setYearA(preset.yearA);
    setTeamACode(preset.teamA);
    setYearB(preset.yearB);
    setTeamBCode(preset.teamB);
    setFormat(preset.format);
    setSeedMode('AUTO');
  };

  const maxOutcomeProb = matchup
    ? Math.max(...matchup.outcomes.map((o) => o.probability), 1)
    : 1;

  return (
    <section
      className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-6"
      aria-labelledby="dream-match-heading"
    >
      {/* 상단 제목 및 추천 드림 매치 프리셋 */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hair pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-accent">
              역대 왕조 & 크로스 시즌 가상 매치업 (2008~{latestSeason})
            </span>
            <span className="rounded-chip bg-surface2 px-2.5 py-0.5 text-[11px] font-semibold text-fg2">
              log5 · 피타고리안 승률 · KBO 홈 어드밴티지(51.96%) 해석적 확률 모델
            </span>
          </div>
          <h3
            id="dream-match-heading"
            className="mt-1.5 text-[19px] font-bold tracking-[-0.03em] text-fg"
          >
            연도·구단 간 가상 포스트시즌 시리즈 승률 시뮬레이터
          </h3>
          <p className="mt-0.5 text-xs text-fg2">
            서로 다른 연도의 우승팀이나 라이벌 구단을 선택하면 정규시즌 실제 성적(승률·득점·팀 ERA·OPS)으로 정규화한 전력 지수(Talent)와 시리즈 홈 배정을 반영해 차전별 스코어 확률 분포를 즉시 계산합니다.
          </p>
        </div>
      </div>

      {/* 프리셋 칩 */}
      <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-2xs font-semibold text-fg3">추천 드림 매치:</span>
        {DREAM_PRESETS.map((preset) => {
          const active =
            yearA === preset.yearA &&
            teamACode === preset.teamA &&
            yearB === preset.yearB &&
            teamBCode === preset.teamB &&
            format === preset.format;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`rounded-chip border px-2.5 py-1 text-xs transition-colors ${
                active
                  ? 'border-accent bg-accent-soft font-bold text-accent'
                  : 'border-line bg-surface2/50 font-medium text-fg2 hover:border-accent/40 hover:text-fg'
              }`}
            >
              {preset.title}
            </button>
          );
        })}
      </div>

      {/* 컨트롤 패널: 팀 A vs 팀 B + 시리즈 포맷 */}
      <div className="mt-4 grid gap-3 lg:grid-cols-12">
        {/* 팀 A 선택 */}
        <div className="rounded-control border border-line bg-surface2/45 p-3.5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-accent">구단 A (좌측 매치업)</span>
            {matchup?.higherSeedSide === 'A' && (
              <span className="rounded-chip bg-accent-soft px-2 py-0.5 text-[10.5px] font-bold text-accent">
                상위 시드 (홈 어드밴티지)
              </span>
            )}
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold text-fg3">시즌 연도</span>
              <select
                value={yearA}
                onChange={(e) => setYearA(Number(e.target.value))}
                className="rounded-control border border-line bg-surface px-2.5 py-1.5 text-[13px] font-bold text-fg"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y} 시즌
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold text-fg3">구단 선택</span>
              <select
                value={teamACode}
                onChange={(e) => setTeamACode(e.target.value as TeamCode)}
                className="rounded-control border border-line bg-surface px-2.5 py-1.5 text-[13px] font-bold text-fg"
              >
                {availableTeamsA.map((code) => (
                  <option key={code} value={code}>
                    {TEAM_ASSETS[code].name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {matchup && (
            <div className="mt-3 flex items-center justify-between border-t border-hair pt-2.5 text-xs">
              <div className="flex items-center gap-2">
                <TeamBadge team={matchup.teamA.teamCode} size={24} radius={7} />
                <span className="font-bold text-fg">
                  {matchup.teamA.year} {matchup.teamA.shortName} (정규 {matchup.teamA.rank}위)
                </span>
              </div>
              <span className="tnum text-fg2">
                {matchup.teamA.wins}승 {matchup.teamA.losses}패 ({rate(matchup.teamA.winRate)})
              </span>
            </div>
          )}
        </div>

        {/* 중앙: 시리즈 방식 & 홈 어드밴티지 설정 */}
        <div className="flex flex-col justify-between rounded-control border border-line bg-surface2/30 p-3.5 lg:col-span-4">
          <div>
            <span className="text-xs font-bold text-fg2">시리즈 방식 및 시드 배정</span>
            <div className="mt-2 flex flex-col gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-fg3">시리즈 포맷</span>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value as DreamSeriesFormat)}
                  className="rounded-control border border-line bg-surface px-2.5 py-1.5 text-[12.5px] font-bold text-fg"
                >
                  {FORMAT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex items-center justify-between gap-1 pt-0.5">
                <span className="text-[11px] font-semibold text-fg3">상위 시드(홈):</span>
                <div className="flex gap-1">
                  {(
                    [
                      { key: 'AUTO', label: '성적순 자동' },
                      { key: 'A', label: `${yearA} ${TEAM_ASSETS[teamACode].shortName}` },
                      { key: 'B', label: `${yearB} ${TEAM_ASSETS[teamBCode].shortName}` },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setSeedMode(item.key)}
                      className={`rounded-chip px-2 py-0.5 text-[11px] transition-colors ${
                        seedMode === item.key
                          ? 'bg-accent font-bold text-white'
                          : 'bg-surface text-fg2 hover:text-fg'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {matchup && (
            <p className="mt-2.5 border-t border-hair pt-2 text-[11px] text-fg3">
              {matchup.homePatternDescription}
            </p>
          )}
        </div>

        {/* 팀 B 선택 */}
        <div className="rounded-control border border-line bg-surface2/45 p-3.5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-fg2">구단 B (우측 매치업)</span>
            {matchup?.higherSeedSide === 'B' && (
              <span className="rounded-chip bg-accent-soft px-2 py-0.5 text-[10.5px] font-bold text-accent">
                상위 시드 (홈 어드밴티지)
              </span>
            )}
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold text-fg3">시즌 연도</span>
              <select
                value={yearB}
                onChange={(e) => setYearB(Number(e.target.value))}
                className="rounded-control border border-line bg-surface px-2.5 py-1.5 text-[13px] font-bold text-fg"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y} 시즌
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold text-fg3">구단 선택</span>
              <select
                value={teamBCode}
                onChange={(e) => setTeamBCode(e.target.value as TeamCode)}
                className="rounded-control border border-line bg-surface px-2.5 py-1.5 text-[13px] font-bold text-fg"
              >
                {availableTeamsB.map((code) => (
                  <option key={code} value={code}>
                    {TEAM_ASSETS[code].name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {matchup && (
            <div className="mt-3 flex items-center justify-between border-t border-hair pt-2.5 text-xs">
              <div className="flex items-center gap-2">
                <TeamBadge team={matchup.teamB.teamCode} size={24} radius={7} />
                <span className="font-bold text-fg">
                  {matchup.teamB.year} {matchup.teamB.shortName} (정규 {matchup.teamB.rank}위)
                </span>
              </div>
              <span className="tnum text-fg2">
                {matchup.teamB.wins}승 {matchup.teamB.losses}패 ({rate(matchup.teamB.winRate)})
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 시뮬레이션 결과 본문 */}
      {!matchup ? (
        <div className="py-12 text-center">
          <div className="mx-auto mb-2.5 h-6 w-6 animate-spin rounded-full border-2 border-line border-t-accent" />
          <p className="text-xs text-fg2">선택한 시즌의 구단 정규시즌 전력을 불러오는 중입니다...</p>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          {/* 좌측 7칸: 시리즈 최종 승리 확률 게이지 + 양 팀 정규시즌 전력 맞대결 표 */}
          <div className="flex flex-col justify-between rounded-control border border-line bg-surface2/35 p-4 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-accent">{matchup.formatLabel} 승리 확률</span>
                <span className="tnum text-xs text-fg3">
                  기대 시리즈 길이: 평균 <strong className="text-fg">{matchup.expectedGames}차전</strong>
                </span>
              </div>

              {/* 양방향 시리즈 승률 프로그레스 바 */}
              <div className="mt-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <TeamBadge team={matchup.teamA.teamCode} size={34} radius={9} />
                  <div>
                    <p className="text-xs font-semibold text-fg2">
                      {matchup.teamA.year} {matchup.teamA.teamName}
                    </p>
                    <p className="tnum text-[22px] font-extrabold tracking-[-0.03em] text-accent">
                      {matchup.seriesWinProbA.toFixed(1)}%
                    </p>
                  </div>
                </div>

                <div className="text-center">
                  <span className="rounded-chip bg-surface px-2.5 py-1 text-[11px] font-bold text-fg2">
                    최다 유력 결과: {matchup.mostLikelyOutcome.label} ({matchup.mostLikelyOutcome.probability}%)
                  </span>
                </div>

                <div className="flex items-center gap-2.5 text-right">
                  <div>
                    <p className="text-xs font-semibold text-fg2">
                      {matchup.teamB.year} {matchup.teamB.teamName}
                    </p>
                    <p className="tnum text-[22px] font-extrabold tracking-[-0.03em] text-fg">
                      {matchup.seriesWinProbB.toFixed(1)}%
                    </p>
                  </div>
                  <TeamBadge team={matchup.teamB.teamCode} size={34} radius={9} />
                </div>
              </div>

              <div className="mt-2.5 flex h-3.5 w-full overflow-hidden rounded-full bg-surface2 p-0.5">
                <div
                  className="h-full rounded-l-full bg-accent transition-all"
                  style={{ width: `${matchup.seriesWinProbA}%` }}
                />
                <div
                  className="h-full rounded-r-full bg-fg3/50 transition-all"
                  style={{ width: `${matchup.seriesWinProbB}%` }}
                />
              </div>

              {/* 양 팀 정규시즌 6대 핵심 전력 지표 비교 */}
              <div className="mt-4 divide-y divide-hair rounded-control border border-line bg-surface px-3.5 py-1.5">
                {[
                  {
                    label: '정규화 전력 지수 (Talent)',
                    valA: rate(matchup.teamA.talent),
                    valB: rate(matchup.teamB.talent),
                    better: matchup.teamA.talent >= matchup.teamB.talent ? 'A' : 'B',
                  },
                  {
                    label: '정규시즌 승률 (순위)',
                    valA: `${rate(matchup.teamA.winRate)} (${matchup.teamA.rank}위)`,
                    valB: `${rate(matchup.teamB.winRate)} (${matchup.teamB.rank}위)`,
                    better: matchup.teamA.winRate >= matchup.teamB.winRate ? 'A' : 'B',
                  },
                  {
                    label: '팀 OPS (출루율+장타율)',
                    valA: rate(matchup.teamA.ops),
                    valB: rate(matchup.teamB.ops),
                    better: matchup.teamA.ops >= matchup.teamB.ops ? 'A' : 'B',
                  },
                  {
                    label: '팀 타율 / 홈런',
                    valA: `${rate(matchup.teamA.avg)} / ${matchup.teamA.homeRuns}홈런`,
                    valB: `${rate(matchup.teamB.avg)} / ${matchup.teamB.homeRuns}홈런`,
                    better: matchup.teamA.avg >= matchup.teamB.avg ? 'A' : 'B',
                  },
                  {
                    label: '팀 평균자책점 (ERA)',
                    valA: matchup.teamA.era.toFixed(2),
                    valB: matchup.teamB.era.toFixed(2),
                    better: matchup.teamA.era <= matchup.teamB.era ? 'A' : 'B',
                  },
                  {
                    label: '팀 WHIP / 경기당 득점',
                    valA: `${matchup.teamA.whip.toFixed(2)} / ${(matchup.teamA.runs / 144).toFixed(2)}점`,
                    valB: `${matchup.teamB.whip.toFixed(2)} / ${(matchup.teamB.runs / 144).toFixed(2)}점`,
                    better: matchup.teamA.whip <= matchup.teamB.whip ? 'A' : 'B',
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-3 items-center py-2 text-[12px]"
                  >
                    <span
                      className={`tnum font-bold ${
                        row.better === 'A' ? 'text-accent' : 'text-fg2'
                      }`}
                    >
                      {row.valA}
                    </span>
                    <span className="text-center text-[11px] font-semibold text-fg3">
                      {row.label}
                    </span>
                    <span
                      className={`tnum text-right font-bold ${
                        row.better === 'B' ? 'text-accent' : 'text-fg2'
                      }`}
                    >
                      {row.valB}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-fg3">
              <span>
                단판 승률 ({matchup.teamA.shortName} 기준): 중립 {matchup.singleGameNeutralProbA}% · 홈{' '}
                {matchup.singleGameHomeAProbA}% · 원정 {matchup.singleGameAwayAProbA}%
              </span>
            </div>
          </div>

          {/* 우측 5칸: 시리즈 최종 스코어별 확률 분포 (4-0 ~ 4-3) */}
          <div className="flex flex-col justify-between rounded-control border border-line bg-surface2/35 p-4 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between border-b border-hair pb-2.5">
                <div>
                  <span className="text-xs font-semibold text-accent">최종 스코어 확률 분포</span>
                  <h4 className="mt-0.5 text-[15px] font-bold tracking-[-0.025em] text-fg">
                    차전별 시리즈 종료 시나리오 (합계 100%)
                  </h4>
                </div>
              </div>

              <div className="mt-3 space-y-2">
                {matchup.outcomes.map((outcome) => {
                  const isMostLikely = outcome.label === matchup.mostLikelyOutcome.label;
                  const barWidth = Math.max(
                    6,
                    Math.min(100, (outcome.probability / maxOutcomeProb) * 100),
                  );
                  const teamAsset =
                    outcome.winnerSide === 'A'
                      ? TEAM_ASSETS[matchup.teamA.teamCode]
                      : TEAM_ASSETS[matchup.teamB.teamCode];
                  const winnerYear =
                    outcome.winnerSide === 'A' ? matchup.teamA.year : matchup.teamB.year;

                  return (
                    <div
                      key={outcome.label}
                      className={`rounded-control border px-3 py-2 ${
                        isMostLikely
                          ? 'border-accent/50 bg-surface shadow-sm'
                          : 'border-line bg-surface/75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <TeamBadge team={teamAsset.code} size={18} radius={5} />
                          <span className="font-bold text-fg">
                            {winnerYear} {outcome.label}
                          </span>
                          {isMostLikely && (
                            <span className="rounded-chip bg-accent-soft px-1.5 py-0.5 text-[10px] font-bold text-accent">
                              최다 확률
                            </span>
                          )}
                        </div>
                        <span className="tnum font-bold text-accent">
                          {outcome.probability.toFixed(1)}%
                        </span>
                      </div>

                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface2">
                        <div
                          className={`h-full rounded-full ${
                            outcome.winnerSide === 'A' ? 'bg-accent' : 'bg-fg2'
                          }`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="mt-3 text-[11px] leading-relaxed text-fg3">
              난수 시뮬레이션이 아닌 동적 계획법(Exact DP Tree)으로 모든 경기 분기(2^7=128가지)의 정확한 확률을 합산해 재실행 시에도 오차가 없습니다.
            </p>
          </div>
        </div>
      )}
    </section>
  );
};
