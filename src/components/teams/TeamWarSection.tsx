'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { TeamBadge } from '@/components/ui/TeamBadge';
import type { TeamSeasonWarRow, TeamWarReport } from '@/lib/team-war';

type SortKey = 'TOTAL' | 'BATTER' | 'PITCHER';
type FilterKey = 'ALL' | 'CURRENT_TEAM' | 'CHAMPIONS';

const fmtWar = (n: number) => n.toFixed(2);
const fmtRate = (n: number) => n.toFixed(3).replace(/^0/, '');

function StackedWarBar({
  batterWar,
  pitcherWar,
  maxTotal,
}: {
  batterWar: number;
  pitcherWar: number;
  maxTotal: number;
}) {
  const safeMax = Math.max(maxTotal, 1);
  const bPos = Math.max(0, batterWar);
  const pPos = Math.max(0, pitcherWar);
  const bPct = Math.min(100, (bPos / safeMax) * 100);
  const pPct = Math.min(Math.max(0, 100 - bPct), (pPos / safeMax) * 100);

  return (
    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-surface2">
      {bPct > 0 && (
        <div
          className="h-full bg-accent transition-all"
          style={{ width: `${bPct}%` }}
          title={`타자 WAR ${fmtWar(batterWar)}`}
        />
      )}
      {pPct > 0 && (
        <div
          className="h-full bg-win transition-all"
          style={{ width: `${pPct}%` }}
          title={`투수 WAR ${fmtWar(pitcherWar)}`}
        />
      )}
    </div>
  );
}

export const TeamWarSection: React.FC<{
  report: TeamWarReport;
  activeYear: number;
  onSelectYear: (year: number) => void;
}> = ({ report, activeYear, onSelectYear }) => {
  const [sortKey, setSortKey] = useState<SortKey>('TOTAL');
  const [filterKey, setFilterKey] = useState<FilterKey>('ALL');
  const [showAll, setShowAll] = useState(false);

  const leagueMaxTotal = useMemo(
    () => Math.max(...report.allTimeRankings.map((r) => r.totalWar), 55),
    [report.allTimeRankings],
  );

  const filteredRankings = useMemo(() => {
    let list = [...report.allTimeRankings];
    if (filterKey === 'CURRENT_TEAM') {
      list = list.filter((r) => r.teamCode === report.teamCode);
    } else if (filterKey === 'CHAMPIONS') {
      list = list.filter((r) => r.isChampion);
    }

    list.sort((a, b) => {
      if (sortKey === 'BATTER') return b.batterWar - a.batterWar || b.totalWar - a.totalWar;
      if (sortKey === 'PITCHER') return b.pitcherWar - a.pitcherWar || b.totalWar - a.totalWar;
      return b.totalWar - a.totalWar || b.winRate - a.winRate;
    });

    return list;
  }, [report.allTimeRankings, report.teamCode, filterKey, sortKey]);

  const visibleRankings = showAll ? filteredRankings : filteredRankings.slice(0, 20);

  const rankOfRow = (r: TeamSeasonWarRow) => {
    if (sortKey === 'BATTER') return r.batterAllTimeRank;
    if (sortKey === 'PITCHER') return r.pitcherAllTimeRank;
    return r.allTimeRank;
  };

  return (
    <div className="flex flex-col gap-5">
      {/* 1. 구단별 연도별 팀 WAR (타자 · 투수 합산) */}
      <section
        aria-label={`${report.teamName} 연도별 팀 WAR`}
        className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hair pb-3.5">
          <div>
            <span className="text-xs font-semibold text-accent">
              구단 연도별 팀 WAR ({report.fromYear}–{report.toYear} · {report.teamSeasons.length}시즌)
            </span>
            <h2 className="mt-0.5 text-[17px] font-bold tracking-[-0.025em] text-fg">
              {report.teamName} 연도별 타자 · 투수 WAR 합산
            </h2>
            <p className="mt-0.5 text-xs text-fg3">
              소속 전 선수의 공식 시즌 WAR을 타자·투수로 나눠 합산했습니다. 연도를 클릭하면 해당 시즌 기록으로 전환됩니다.
            </p>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-medium text-fg2">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-accent" />
              타자 WAR
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-win" />
              투수 WAR
            </span>
          </div>
        </div>

        {/* 구단 WAR 핵심 지표 3종 */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {report.teamPeak && (
            <div className="rounded-control border border-accent/30 bg-accent-soft/45 px-3.5 py-3">
              <p className="text-[11px] font-semibold text-accent">구단 역대 최고 팀 WAR</p>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="tnum text-[18px] font-extrabold text-fg">
                  {fmtWar(report.teamPeak.totalWar)}
                </span>
                <span className="tnum rounded-chip bg-surface px-2 py-0.5 text-[11px] font-bold text-accent">
                  KBO 역대 {report.teamPeak.allTimeRank}위 / {report.totalTeamSeasons}
                </span>
              </div>
              <p className="tnum mt-1 text-[11.5px] text-fg2">
                {report.teamPeak.year} {report.teamPeak.seasonShortName} · 타자{' '}
                {fmtWar(report.teamPeak.batterWar)} + 투수 {fmtWar(report.teamPeak.pitcherWar)}
              </p>
            </div>
          )}

          {report.teamPeakBatter && (
            <div className="rounded-control border border-line bg-surface2/55 px-3.5 py-3">
              <p className="text-[11px] font-semibold text-fg3">구단 역대 최강 타선 WAR</p>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="tnum text-[18px] font-extrabold text-accent">
                  {fmtWar(report.teamPeakBatter.batterWar)}
                </span>
                <span className="tnum text-[11px] font-semibold text-fg2">
                  역대 타자 {report.teamPeakBatter.batterAllTimeRank}위
                </span>
              </div>
              <p className="tnum mt-1 text-[11.5px] text-fg2">
                {report.teamPeakBatter.year} {report.teamPeakBatter.seasonShortName} (총 WAR{' '}
                {fmtWar(report.teamPeakBatter.totalWar)})
              </p>
            </div>
          )}

          {report.teamPeakPitcher && (
            <div className="rounded-control border border-line bg-surface2/55 px-3.5 py-3">
              <p className="text-[11px] font-semibold text-fg3">구단 역대 최강 마운드 WAR</p>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="tnum text-[18px] font-extrabold text-win">
                  {fmtWar(report.teamPeakPitcher.pitcherWar)}
                </span>
                <span className="tnum text-[11px] font-semibold text-fg2">
                  역대 투수 {report.teamPeakPitcher.pitcherAllTimeRank}위
                </span>
              </div>
              <p className="tnum mt-1 text-[11.5px] text-fg2">
                {report.teamPeakPitcher.year} {report.teamPeakPitcher.seasonShortName} (총 WAR{' '}
                {fmtWar(report.teamPeakPitcher.totalWar)})
              </p>
            </div>
          )}
        </div>

        {/* 연도별 타자·투수·합계 WAR 테이블 + 스택 바 */}
        <div className="custom-scrollbar -mx-1 mt-4 overflow-x-auto px-1">
          <table className="w-full border-collapse" style={{ minWidth: 640 }}>
            <thead>
              <tr className="border-b border-line text-2xs font-semibold text-fg3">
                <th className="py-2 text-left">시즌</th>
                <th className="w-[30%] py-2 text-left">타자 + 투수 WAR 구성</th>
                <th className="py-2 text-right">타자 WAR</th>
                <th className="py-2 text-right">투수 WAR</th>
                <th className="py-2 text-right">합계 WAR</th>
                <th className="py-2 text-center">당해 WAR</th>
                <th className="py-2 text-center">역대 전체</th>
                <th className="py-2 text-right">정규 성적</th>
              </tr>
            </thead>
            <tbody>
              {report.teamSeasons.map((row) => {
                const isActive = row.year === activeYear;
                const isPeak = report.teamPeak?.year === row.year;
                return (
                  <tr
                    key={row.year}
                    onClick={() => onSelectYear(row.year)}
                    className={`cursor-pointer border-t border-hair transition-colors hover:bg-surface2/70 ${
                      isActive ? 'bg-accent-soft/40' : ''
                    }`}
                  >
                    <td className="tnum py-2.5 pr-2 text-left text-[13px] font-bold text-fg">
                      <div className="flex items-center gap-1.5">
                        <span>{row.year}</span>
                        {row.isChampion && (
                          <span className="rounded-chip bg-accent px-1.5 py-0.5 text-[10px] font-bold text-white">
                            우승
                          </span>
                        )}
                        {isPeak && !row.isChampion && (
                          <span className="rounded-chip bg-accent-soft px-1.5 py-0.5 text-[10px] font-bold text-accent">
                            최고
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 pr-4">
                      <StackedWarBar
                        batterWar={row.batterWar}
                        pitcherWar={row.pitcherWar}
                        maxTotal={leagueMaxTotal}
                      />
                    </td>
                    <td className="tnum py-2.5 text-right text-[12.5px] font-semibold text-accent">
                      {fmtWar(row.batterWar)}
                    </td>
                    <td className="tnum py-2.5 text-right text-[12.5px] font-semibold text-win">
                      {fmtWar(row.pitcherWar)}
                    </td>
                    <td className="tnum py-2.5 text-right text-[13px] font-extrabold text-fg">
                      {fmtWar(row.totalWar)}
                    </td>
                    <td className="tnum py-2.5 text-center text-[12px] font-semibold text-fg2">
                      {row.leagueWarRank}위
                    </td>
                    <td className="tnum py-2.5 text-center text-[12px]">
                      <span
                        className={`rounded-chip px-2 py-0.5 font-bold ${
                          row.allTimeRank <= 10
                            ? 'bg-accent-soft text-accent'
                            : 'bg-surface2 text-fg2'
                        }`}
                      >
                        {row.allTimeRank}위
                      </span>
                    </td>
                    <td className="tnum py-2.5 text-right text-[12px] text-fg2">
                      {row.wins}승 {row.losses}패 ({row.regularRank}위 · {fmtRate(row.winRate)})
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. 역대 KBO 프로야구 팀 시즌 WAR 종합 순위 (전체 100개 팀-시즌) */}
      <section
        aria-label="역대 KBO 팀별 WAR 종합 순위"
        className="rounded-card border border-line bg-surface p-5 shadow-card sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hair pb-3.5">
          <div>
            <span className="text-xs font-semibold text-accent">
              역대 KBO 팀 시즌 WAR 종합 랭킹 ({report.fromYear}–{report.toYear} · 전체{' '}
              {report.totalTeamSeasons}개 팀-시즌)
            </span>
            <h2 className="mt-0.5 text-[17px] font-bold tracking-[-0.025em] text-fg">
              역대 최강 팀 WAR 순위 (투수 + 타자 합산)
            </h2>
            <p className="mt-0.5 text-xs text-fg3">
              공개 기간 내 모든 구단·연도 시즌을 한눈에 비교합니다. {report.shortName} 시즌은 파란색으로 강조됩니다.
            </p>
          </div>

          <div className="flex gap-1 rounded-control bg-track p-[3px]">
            {(
              [
                { key: 'TOTAL', label: '총 WAR 순' },
                { key: 'BATTER', label: '타자 WAR 순' },
                { key: 'PITCHER', label: '투수 WAR 순' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSortKey(tab.key)}
                className={`rounded-chip px-2.5 py-1 text-xs transition-colors ${
                  sortKey === tab.key
                    ? 'bg-thumb font-bold text-fg shadow-thumb'
                    : 'font-medium text-fg2 hover:text-fg'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* 필터 칩 */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { key: 'ALL', label: `전체 구단 (${report.totalTeamSeasons})` },
                { key: 'CURRENT_TEAM', label: `${report.shortName}만 보기 (${report.teamSeasons.length})` },
                { key: 'CHAMPIONS', label: '한국시리즈 우승팀만' },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => {
                  setFilterKey(f.key);
                  setShowAll(f.key !== 'ALL');
                }}
                className={`rounded-chip border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  filterKey === f.key
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-line bg-surface2/55 text-fg2 hover:text-fg'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <span className="tnum text-[11px] text-fg3">
            표시 중: {visibleRankings.length} / {filteredRankings.length}개 팀-시즌
          </span>
        </div>

        {/* 역대 팀 WAR 순위표 */}
        <div className="custom-scrollbar -mx-1 mt-3.5 overflow-x-auto px-1">
          <table className="w-full border-collapse" style={{ minWidth: 640 }}>
            <thead>
              <tr className="border-b border-line text-2xs font-semibold text-fg3">
                <th className="w-14 py-2 text-center">순위</th>
                <th className="py-2 text-left">시즌 · 구단</th>
                <th className="w-[26%] py-2 text-left">WAR 구성</th>
                <th className="py-2 text-right">총 WAR</th>
                <th className="py-2 text-right">타자 WAR</th>
                <th className="py-2 text-right">투수 WAR</th>
                <th className="py-2 text-right">시즌 성적</th>
              </tr>
            </thead>
            <tbody>
              {visibleRankings.map((row) => {
                const isCurrentTeam = row.teamCode === report.teamCode;
                const displayRank = rankOfRow(row);
                return (
                  <tr
                    key={`${row.year}-${row.teamCode}`}
                    className={`border-t border-hair transition-colors hover:bg-surface2/70 ${
                      isCurrentTeam ? 'bg-accent-soft/45' : ''
                    }`}
                  >
                    <td className="tnum py-2.5 text-center">
                      <span
                        className={`inline-flex h-6 min-w-[24px] items-center justify-center rounded-full px-1.5 text-[11.5px] font-extrabold ${
                          displayRank === 1
                            ? 'bg-accent text-white'
                            : displayRank <= 3
                              ? 'bg-accent-soft text-accent'
                              : 'text-fg2'
                        }`}
                      >
                        {displayRank}
                      </span>
                    </td>
                    <td className="py-2.5 text-left">
                      <Link
                        href={`/teams/${row.teamCode}?year=${row.year}`}
                        className="inline-flex items-center gap-2 hover:text-accent"
                      >
                        <TeamBadge
                          team={row.teamCode}
                          fallbackLabel={row.seasonShortName}
                          size={22}
                          radius={6}
                        />
                        <span className="tnum text-[13px] font-bold text-fg">
                          {row.year} {row.seasonShortName}
                        </span>
                        {row.isChampion && (
                          <span className="rounded-chip bg-accent px-1.5 py-0.5 text-[10px] font-bold text-white">
                            우승
                          </span>
                        )}
                        {isCurrentTeam && (
                          <span className="rounded-chip bg-surface px-1.5 py-0.5 text-[10px] font-bold text-accent">
                            현재 팀
                          </span>
                        )}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-3">
                      <StackedWarBar
                        batterWar={row.batterWar}
                        pitcherWar={row.pitcherWar}
                        maxTotal={leagueMaxTotal}
                      />
                    </td>
                    <td
                      className={`tnum py-2.5 text-right text-[13px] ${
                        sortKey === 'TOTAL' ? 'font-extrabold text-fg' : 'font-semibold text-fg2'
                      }`}
                    >
                      {fmtWar(row.totalWar)}
                    </td>
                    <td
                      className={`tnum py-2.5 text-right text-[12.5px] ${
                        sortKey === 'BATTER' ? 'font-extrabold text-accent' : 'font-semibold text-accent/90'
                      }`}
                    >
                      {fmtWar(row.batterWar)}
                    </td>
                    <td
                      className={`tnum py-2.5 text-right text-[12.5px] ${
                        sortKey === 'PITCHER' ? 'font-extrabold text-win' : 'font-semibold text-win/90'
                      }`}
                    >
                      {fmtWar(row.pitcherWar)}
                    </td>
                    <td className="tnum py-2.5 text-right text-[12px] text-fg2">
                      {row.wins}승 {row.losses}패
                      {row.draws > 0 ? ` ${row.draws}무` : ''} · 정규 {row.regularRank}위
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredRankings.length > 20 && (
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAll((v) => !v)}
              className="rounded-control border border-line bg-surface2/60 px-4 py-2 text-xs font-bold text-fg transition-colors hover:border-accent/50 hover:text-accent"
            >
              {showAll
                ? 'Top 20으로 접기'
                : `전체 ${filteredRankings.length}개 팀-시즌 모두 보기 (1~${filteredRankings.length}위)`}
            </button>
          </div>
        )}

        <p className="mt-3 text-[11px] leading-relaxed text-fg3">
          출처: <strong>네이버 스포츠 공식 API(스포츠투아이 연동 WAR)</strong> 기준. 타자·투수 WAR이 동시 공개된 {report.fromYear}–{report.toYear}년({report.toYear - report.fromYear + 1}시즌, 총{' '}
          {report.totalTeamSeasons}개 팀-시즌) 동안 각 구단 소속 전 선수의 공식 시즌 WAR을 합산했습니다. (2014–2016년은 투수 WAR만 공개되어 제외 · 스탯티즈 sWAR과는 산출 기준 차이로 수치가 다를 수 있습니다.)
        </p>
      </section>
    </div>
  );
};
