'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AllTimeCategoryId,
  AllTimeRecordsReport,
  MilestoneCountdownItem,
} from '@/lib/all-time-records';
import { TeamBadge } from '@/components/ui/TeamBadge';
import { TEAM_ASSETS, TeamCode } from '@/lib/team-assets';

interface AllTimeRecordsViewProps {
  data: AllTimeRecordsReport;
}

const fmtInt = (n: number) => Math.round(n).toLocaleString('ko-KR');

function teamAccent(teamCode: string): string {
  const asset = TEAM_ASSETS[teamCode as TeamCode];
  return asset?.light[0] ?? '#3182F6';
}

export const AllTimeRecordsView: React.FC<AllTimeRecordsViewProps> = ({ data }) => {
  const [group, setGroup] = useState<'HITTER' | 'PITCHER'>('HITTER');
  const [categoryId, setCategoryId] = useState<AllTimeCategoryId>('HITTER_HITS');
  const [activeOnly, setActiveOnly] = useState(false);

  const [milestoneFilter, setMilestoneFilter] = useState<'ALL' | 'HITTER' | 'PITCHER'>('ALL');
  const [imminentOnly, setImminentOnly] = useState(false);
  const [showAllMilestones, setShowAllMilestones] = useState(false);

  const groupBoards = useMemo(
    () => data.leaderboards.filter((b) => b.group === group),
    [data.leaderboards, group],
  );

  const selectedBoard = useMemo(() => {
    const exact = data.leaderboards.find((b) => b.id === categoryId && b.group === group);
    return exact ?? groupBoards[0];
  }, [data.leaderboards, categoryId, group, groupBoards]);

  const rows = useMemo(() => {
    if (!selectedBoard) return [];
    return activeOnly ? selectedBoard.activeLeaders : selectedBoard.leaders;
  }, [selectedBoard, activeOnly]);

  const maxRowValue = rows[0]?.value ?? 1;

  const filteredMilestones = useMemo(() => {
    return data.milestones.filter((m) => {
      if (milestoneFilter !== 'ALL' && m.playerType !== milestoneFilter) return false;
      if (imminentOnly && !m.likelyNextSeason) return false;
      return true;
    });
  }, [data.milestones, milestoneFilter, imminentOnly]);

  const visibleMilestones = showAllMilestones
    ? filteredMilestones
    : filteredMilestones.slice(0, 9);

  const likelyCount = useMemo(
    () => data.milestones.filter((m) => m.likelyNextSeason).length,
    [data.milestones],
  );

  const handleGroupChange = (nextGroup: 'HITTER' | 'PITCHER') => {
    setGroup(nextGroup);
    const first = data.leaderboards.find((b) => b.group === nextGroup);
    if (first) setCategoryId(first.id);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* 상단 요약 KPI + 집계 범위 안내 */}
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-control border border-line bg-surface2/60 p-3.5">
            <p className="text-[11px] font-medium text-fg3">통산 보정 범위</p>
            <p className="tnum mt-1 text-[20px] font-bold tracking-[-0.03em] text-fg">
              KBO 공식 통산
            </p>
            <p className="mt-0.5 text-[11px] text-fg3">
              2007 이전 데뷔 {fmtInt(data.kboEnrichedCount)}명 KBO 보정
            </p>
          </div>

          <div className="rounded-control border border-line bg-surface2/60 p-3.5">
            <p className="text-[11px] font-medium text-fg3">누적 집계 선수</p>
            <p className="tnum mt-1 text-[20px] font-bold tracking-[-0.03em] text-fg">
              {fmtInt(data.totalHittersIndexed + data.totalPitchersIndexed)}명
            </p>
            <p className="mt-0.5 text-[11px] text-fg3">
              타자 {fmtInt(data.totalHittersIndexed)} · 투수 {fmtInt(data.totalPitchersIndexed)}
            </p>
          </div>

          <div className="rounded-control border border-line bg-surface2/60 p-3.5">
            <p className="text-[11px] font-medium text-fg3">{data.toYear} 현역 출전</p>
            <p className="tnum mt-1 text-[20px] font-bold tracking-[-0.03em] text-fg">
              {fmtInt(data.activePlayerCount)}명
            </p>
            <p className="mt-0.5 text-[11px] text-fg3">최신 시즌 공식 출장 기준</p>
          </div>

          <div className="rounded-control border border-line bg-surface2/60 p-3.5">
            <p className="text-[11px] font-medium text-fg3">현역 대기록 카운트다운</p>
            <p className="tnum mt-1 text-[20px] font-bold tracking-[-0.03em] text-accent">
              {data.milestones.length}건
            </p>
            <p className="mt-0.5 text-[11px] text-fg3">
              {data.toYear + 1} 달성 유력 {likelyCount}건
            </p>
          </div>
        </div>

        <div className="rounded-control border border-line bg-surface2/40 px-3.5 py-2.5 text-[12px] leading-relaxed text-fg2">
          <span className="font-semibold text-fg">집계 기준 안내:</span>{' '}
          <span className="tnum font-semibold text-fg">
            {data.fromYear}~{data.toYear}
          </span>{' '}
          시즌 1경기 이상 출장한 KBO 선수를 대상으로 하며, 2007년 이전 데뷔 선수(박용택·최정·최형우·류현진·송진우·이승엽·양준혁·오승환 등{' '}
          <span className="tnum font-semibold text-fg">{fmtInt(data.kboEnrichedCount)}명</span>)의 데뷔 초 기록까지{' '}
          <span className="font-semibold text-fg">KBO 공식 기록실</span>에서 실시간 보정해 전체 통산 기록으로 반영했습니다.
          WAR 랭킹은 공식 제공 구간({data.warFromYear}~{data.toYear}) 기준입니다.
        </div>
      </div>

      {/* 섹션 1: 현역 선수 대기록(마일스톤) 달성 카운트다운 */}
      <section className="rounded-control border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-[15px] font-bold tracking-[-0.025em] text-fg">
                현역 선수 대기록 달성 카운트다운
              </h3>
              <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-semibold text-accent">
                {data.toYear} 현역
              </span>
            </div>
            <p className="mt-0.5 text-[12px] text-fg3">
              주요 KBO 통산 대기록 돌파가 임박한 현역 선수와 {data.toYear} 시즌 페이스 기준 달성 전망입니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex rounded-control bg-track p-[3px]">
              {(
                [
                  { id: 'ALL', label: '전체' },
                  { id: 'HITTER', label: '타자' },
                  { id: 'PITCHER', label: '투수' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMilestoneFilter(opt.id)}
                  className={`rounded-chip px-2.5 py-1 text-[12px] transition-colors ${
                    milestoneFilter === opt.id
                      ? 'bg-thumb font-semibold text-fg shadow-thumb'
                      : 'font-medium text-fg2 hover:text-fg'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setImminentOnly((v) => !v)}
              className={`rounded-control border px-2.5 py-1.5 text-[12px] font-semibold transition-colors ${
                imminentOnly
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-line bg-surface text-fg2 hover:bg-surface2 hover:text-fg'
              }`}
            >
              {data.toYear + 1} 달성 유력만 ({likelyCount})
            </button>
          </div>
        </div>

        {visibleMilestones.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-fg3">
            선택한 조건에 해당하는 대기록 카운트다운 후보가 없습니다.
          </p>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {visibleMilestones.map((item) => (
                <MilestoneCard key={item.id} item={item} latestYear={data.toYear} />
              ))}
            </div>

            {filteredMilestones.length > 9 && (
              <div className="mt-4 flex justify-center">
                <button
                  type="button"
                  onClick={() => setShowAllMilestones((v) => !v)}
                  className="rounded-control border border-line bg-surface px-4 py-2 text-[12px] font-semibold text-fg2 transition-colors hover:bg-surface2 hover:text-fg"
                >
                  {showAllMilestones
                    ? '접기 (상위 9건만 보기)'
                    : `대기록 카운트다운 더 보기 (${filteredMilestones.length - 9}건 더 있음)`}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* 섹션 2: KBO 통산 랭킹 Top 20 리더보드 */}
      <section className="rounded-control border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-3 border-b border-hair pb-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-[15px] font-bold tracking-[-0.025em] text-fg">
              KBO 공식 통산 랭킹 Top 20
            </h3>
            <p className="mt-0.5 text-[12px] text-fg3">
              {selectedBoard?.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* 타자 / 투수 전환 */}
            <div className="flex rounded-control bg-track p-[3px]">
              <button
                type="button"
                onClick={() => handleGroupChange('HITTER')}
                className={`rounded-chip px-3 py-1 text-[12px] transition-colors ${
                  group === 'HITTER'
                    ? 'bg-thumb font-semibold text-fg shadow-thumb'
                    : 'font-medium text-fg2 hover:text-fg'
                }`}
              >
                타자 통산
              </button>
              <button
                type="button"
                onClick={() => handleGroupChange('PITCHER')}
                className={`rounded-chip px-3 py-1 text-[12px] transition-colors ${
                  group === 'PITCHER'
                    ? 'bg-thumb font-semibold text-fg shadow-thumb'
                    : 'font-medium text-fg2 hover:text-fg'
                }`}
              >
                투수 통산
              </button>
            </div>

            {/* 현역만 보기 토글 */}
            <button
              type="button"
              onClick={() => setActiveOnly((v) => !v)}
              className={`rounded-control border px-2.5 py-1.5 text-[12px] font-semibold transition-colors ${
                activeOnly
                  ? 'border-accent bg-accent/10 text-accent'
                  : 'border-line bg-surface text-fg2 hover:bg-surface2 hover:text-fg'
              }`}
            >
              {activeOnly ? '현역(2026)만 보는 중' : '현역(2026)만 보기'}
            </button>
          </div>
        </div>

        {/* 부문 칩 */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {groupBoards.map((board) => {
            const active = board.id === selectedBoard?.id;
            return (
              <button
                key={board.id}
                type="button"
                onClick={() => setCategoryId(board.id)}
                className={`rounded-chip px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                  active
                    ? 'bg-fg text-surface'
                    : 'bg-surface2 text-fg2 hover:bg-line/70 hover:text-fg'
                }`}
              >
                {board.shortLabel}
                {board.isWarMetric && (
                  <span className="ml-1 text-[10px] opacity-75">17~</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Top 3 포디움 카드 */}
        {rows.length >= 3 && (
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {rows.slice(0, 3).map((entry, idx) => {
              const medalStyles = [
                'border-amber-400/50 bg-amber-500/[0.06]',
                'border-slate-400/40 bg-slate-500/[0.05]',
                'border-orange-400/40 bg-orange-500/[0.05]',
              ];
              const rankBadge = [
                'bg-amber-500 text-white',
                'bg-slate-500 text-white',
                'bg-orange-600 text-white',
              ];

              return (
                <Link
                  key={entry.playerId}
                  href={`/players/${entry.playerId}`}
                  className={`group flex flex-col justify-between rounded-control border p-3.5 transition-colors hover:border-accent/60 ${medalStyles[idx]}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`tnum flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${rankBadge[idx]}`}
                      >
                        {entry.rank}
                      </span>
                      <TeamBadge
                        team={entry.teamCode || entry.teamName}
                        fallbackLabel={entry.teamShortName.slice(0, 2)}
                        size={30}
                        radius={8}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[14px] font-bold text-fg group-hover:text-accent">
                            {entry.name}
                          </span>
                          {entry.isActive && (
                            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                              현역
                            </span>
                          )}
                        </div>
                        <p className="tnum text-[11px] text-fg3">
                          {entry.teamShortName || entry.teamName} · {entry.firstYear}~{entry.lastYear} ({entry.seasons}시즌)
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between gap-2">
                    <span className="tnum text-[22px] font-extrabold tracking-[-0.03em] text-fg">
                      {entry.formattedValue}
                      {selectedBoard &&
                        !entry.formattedValue.endsWith(selectedBoard.unit) &&
                        !['WAR', '이닝'].includes(selectedBoard.unit) &&
                        !['승', 'K', 'SV', 'HLD'].some((s) => entry.formattedValue.endsWith(s)) && (
                          <span className="ml-0.5 text-[12px] font-semibold text-fg3">
                            {selectedBoard.unit}
                          </span>
                        )}
                    </span>
                    <span className="truncate text-[11px] text-fg3">{entry.subStat}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Top 20 전체 테이블 */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-line text-[11px] font-semibold text-fg3">
                <th className="w-12 py-2 pl-2">순위</th>
                <th className="py-2">선수</th>
                <th className="py-2">구단 · 활동 기간</th>
                <th className="w-48 py-2 text-right pr-3">
                  {selectedBoard?.label ?? '기록'}
                </th>
                <th className="py-2 pl-2">통산 보조 지표</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hair text-[13px]">
              {rows.map((entry) => {
                const ratio = maxRowValue > 0 ? Math.max(8, (entry.value / maxRowValue) * 100) : 0;
                const barColor = teamAccent(entry.teamCode);

                return (
                  <tr
                    key={entry.playerId}
                    className="transition-colors hover:bg-surface2/60"
                  >
                    <td className="tnum py-2.5 pl-2 font-bold text-fg2">{entry.rank}</td>
                    <td className="py-2.5">
                      <Link
                        href={`/players/${entry.playerId}`}
                        className="group inline-flex items-center gap-2"
                      >
                        <TeamBadge
                          team={entry.teamCode || entry.teamName}
                          fallbackLabel={entry.teamShortName.slice(0, 2)}
                          size={24}
                          radius={6}
                        />
                        <span className="font-semibold text-fg group-hover:text-accent">
                          {entry.name}
                        </span>
                        {entry.isActive ? (
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                            현역
                          </span>
                        ) : (
                          <span className="rounded bg-surface2 px-1.5 py-0.5 text-[10px] font-medium text-fg3">
                            은퇴
                          </span>
                        )}
                      </Link>
                    </td>
                    <td className="tnum py-2.5 text-[12px] text-fg2">
                      {entry.teamShortName || entry.teamName}{' '}
                      <span className="text-fg3">
                        · {entry.firstYear}~{entry.lastYear} ({entry.seasons}시즌)
                      </span>
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="flex flex-col items-end gap-1">
                        <span className="tnum text-[14px] font-bold text-fg">
                          {entry.formattedValue}
                        </span>
                        <div className="h-1.5 w-32 overflow-hidden rounded-full bg-track">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${ratio}%`,
                              backgroundColor: barColor,
                              opacity: entry.rank <= 3 ? 0.95 : 0.65,
                            }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="tnum py-2.5 pl-2 text-[12px] text-fg3">
                      {entry.subStat}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

const MilestoneCard: React.FC<{ item: MilestoneCountdownItem; latestYear: number }> = ({
  item,
  latestYear,
}) => {
  const accent = teamAccent(item.teamCode);

  return (
    <Link
      href={`/players/${item.playerId}`}
      className="group relative flex flex-col justify-between overflow-hidden rounded-control border border-line bg-surface2/40 p-3.5 transition-all hover:border-accent/60 hover:bg-surface2/80"
    >
      {/* 좌측 구단 포인트 바 */}
      <div
        className="absolute inset-y-0 left-0 w-1"
        style={{ backgroundColor: accent }}
      />

      <div className="pl-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <TeamBadge
              team={item.teamCode || item.teamName}
              fallbackLabel={item.teamShortName.slice(0, 2)}
              size={28}
              radius={7}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-[14px] font-bold text-fg group-hover:text-accent">
                  {item.name}
                </span>
                <span className="text-[11px] font-medium text-fg3">
                  {item.teamShortName}
                </span>
              </div>
              <p className="text-[11px] text-fg3">
                {item.metricLabel} · {item.firstYear}~ ({item.seasons}시즌)
              </p>
            </div>
          </div>

          <span className="tnum shrink-0 rounded-chip bg-fg px-2 py-0.5 text-[11px] font-bold text-surface">
            앞으로 {fmtInt(item.remaining)}
            {item.unit}
          </span>
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-2">
          <span className="text-[13px] font-bold text-fg">
            {item.milestoneLabel} 도전
          </span>
          {item.likelyNextSeason && (
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
              {latestYear + 1} 달성 유력
            </span>
          )}
        </div>

        {/* 진행률 바 */}
        <div className="mt-2">
          <div className="h-2 w-full overflow-hidden rounded-full bg-track">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${Math.min(100, item.progressPct)}%`,
                backgroundColor: accent,
              }}
            />
          </div>
          <div className="tnum mt-1.5 flex items-center justify-between text-[11px] text-fg3">
            <span>
              현재 <strong className="font-semibold text-fg">{fmtInt(item.current)}</strong> /{' '}
              {fmtInt(item.target)} ({item.progressPct.toFixed(1)}%)
            </span>
            <span>
              {latestYear}년 {fmtInt(item.lastSeasonValue)}
              {item.unit}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
};
