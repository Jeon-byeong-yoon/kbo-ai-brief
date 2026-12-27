'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { TeamBadge } from '@/components/ui/TeamBadge';
import { TEAM_ASSETS, type TeamCode } from '@/lib/team-assets';
import type {
  ForeignPlayerSlot2027,
  Season2027PreviewReport,
  Team2027Projection,
} from '@/lib/season-2027-preview';

const pct = (n: number) => (n >= 10 ? n.toFixed(1) : n >= 0.1 ? n.toFixed(1) : n > 0 ? '<0.1' : '0.0');
const signedWar = (n: number) => (n > 0 ? `+${n.toFixed(2)}` : n < 0 ? n.toFixed(2) : '0.00');

const th = 'whitespace-nowrap pb-2.5 text-center text-2xs font-semibold text-fg3';
const td = 'tnum border-t border-hair py-2.5 text-center text-[12.5px] text-fg2';

function statusBadgeClass(status: ForeignPlayerSlot2027['status']) {
  if (status === '신규 영입') {
    return 'bg-win-soft text-win';
  }
  if (status === '재계약') {
    return 'bg-accent-soft text-accent';
  }
  return 'bg-amber-500/15 text-amber-700 dark:text-amber-300';
}

function deltaColorClass(delta: number) {
  if (delta >= 0.05) return 'text-win font-semibold';
  if (delta <= -0.05) return 'text-lose font-semibold';
  return 'text-fg3';
}

export const Season2027Preview: React.FC<{
  favoriteTeam?: string;
}> = ({ favoriteTeam = 'NONE' }) => {
  const [unsignedMode, setUnsignedMode] = useState<'retain' | 'leave'>('retain');
  const [report, setReport] = useState<Season2027PreviewReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedTeam, setSelectedTeam] = useState<'ALL' | TeamCode>('ALL');
  const rosterBoardRef = useRef<HTMLElement | null>(null);

  const loadPreview = async (mode: 'retain' | 'leave', refresh = false) => {
    if (refresh) setIsRefreshing(true);
    else setIsLoading(true);
    setError('');
    try {
      const url = `/api/predictions/2027?unsignedMode=${mode}${refresh ? '&refresh=1' : ''}`;
      const res = await fetch(url);
      const json = await res.json();
      if (json.success && json.data) {
        setReport(json.data as Season2027PreviewReport);
      } else {
        setReport(null);
        setError(json.error ?? '2027 시즌 프리뷰를 불러오지 못했습니다.');
      }
    } catch {
      setReport(null);
      setError('2027 시즌 프리뷰를 불러오지 못했습니다.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    void loadPreview(unsignedMode, false);
  }, [unsignedMode]);

  const filteredTeams = useMemo(() => {
    if (!report) return [];
    if (selectedTeam === 'ALL') return report.teams;
    return report.teams.filter((t) => t.teamCode === selectedTeam);
  }, [report, selectedTeam]);

  const handleSelectTeamFromTable = (code: TeamCode) => {
    setSelectedTeam((prev) => (prev === code ? 'ALL' : code));
    rosterBoardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (isLoading && !report) {
    return (
      <div className="rounded-card border border-line bg-surface py-24 text-center shadow-card">
        <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-line border-t-accent" />
        <p className="text-[13px] text-fg2">
          2026 공식 WAR과 스토브리그 이적 내역을 반영해 2027 시즌을 20,000회 시뮬레이션하는 중입니다
        </p>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="rounded-card border border-line bg-surface py-20 text-center shadow-card">
        <p className="text-[13px] text-fg2">{error || '2027 시즌 프리뷰를 불러오지 못했습니다.'}</p>
      </div>
    );
  }

  const maxOdds = Math.max(...report.teams.map((t) => t.championshipOdds), 1);
  const asianConfirmed = report.teams.reduce(
    (sum, t) =>
      sum +
      t.foreignRoster.filter((slot) => slot.category === 'ASIAN_QUOTA' && slot.status !== '아직 미정').length,
    0,
  );
  const unsignedTotal = report.teams.reduce((sum, t) => sum + t.unsignedOwnFAs.length, 0);

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {/* KPI 요약 4카드 */}
      <section aria-label="2027 시즌 핵심 지표" className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="min-w-0 rounded-card border border-accent/35 bg-surface p-3.5 shadow-card sm:p-4">
          <p className="text-2xs font-semibold text-accent">2027 예상 우승 1순위</p>
          <div className="mt-2 flex items-center gap-2.5">
            <TeamBadge team={report.summary.favoriteTeam.teamCode} size={30} radius={8} />
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold tracking-[-0.025em] text-fg">
                {report.summary.favoriteTeam.shortName}{' '}
                <span className="tnum text-accent">
                  {pct(report.summary.favoriteTeam.championshipOdds)}%
                </span>
              </p>
              <p className="tnum text-[11px] text-fg3">
                예상 WAR {report.summary.favoriteTeam.projectedTotalWar.toFixed(2)} · 예상{' '}
                {report.summary.favoriteTeam.projectedWins.toFixed(1)}승
              </p>
            </div>
          </div>
        </div>

        <div className="min-w-0 rounded-card border border-line bg-surface p-3.5 shadow-card sm:p-4">
          <p className="text-2xs font-semibold text-win">스토브리그 최대 전력 상승</p>
          <div className="mt-2 flex items-center gap-2.5">
            <TeamBadge team={report.summary.biggestWinner.teamCode} size={30} radius={8} />
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold tracking-[-0.025em] text-fg">
                {report.summary.biggestWinner.shortName}{' '}
                <span className="tnum text-win">
                  {signedWar(report.summary.biggestWinner.deltaTotalWar)}
                </span>
              </p>
              <p className="tnum text-[11px] text-fg3">
                26년 {report.summary.biggestWinner.rank2026}위 → 예상{' '}
                {report.summary.biggestWinner.projectedRank}위
              </p>
            </div>
          </div>
        </div>

        <div className="min-w-0 rounded-card border border-line bg-surface p-3.5 shadow-card sm:p-4">
          <p className="text-2xs font-semibold text-lose">스토브리그 최대 전력 유출</p>
          <div className="mt-2 flex items-center gap-2.5">
            <TeamBadge team={report.summary.biggestLoser.teamCode} size={30} radius={8} />
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold tracking-[-0.025em] text-fg">
                {report.summary.biggestLoser.shortName}{' '}
                <span className="tnum text-lose">
                  {signedWar(report.summary.biggestLoser.deltaTotalWar)}
                </span>
              </p>
              <p className="tnum text-[11px] text-fg3">
                26년 {report.summary.biggestLoser.rank2026}위 → 예상{' '}
                {report.summary.biggestLoser.projectedRank}위
              </p>
            </div>
          </div>
        </div>

        <div className="min-w-0 rounded-card border border-line bg-surface p-3.5 shadow-card sm:p-4">
          <p className="text-2xs font-semibold text-fg3">외인 3 + 아시아쿼터 1 현황</p>
          <div className="mt-2">
            <p className="tnum text-[17px] font-bold tracking-[-0.03em] text-fg">
              {report.summary.totalForeignConfirmed}
              <span className="text-[13px] font-medium text-fg3">
                {' '}
                / {report.summary.totalForeignSlots}명 확정
              </span>
            </p>
            <p className="tnum mt-0.5 text-[11px] text-fg3">
              아시아쿼터 {asianConfirmed}/10 전원 투수 · {report.asOf} 기준
            </p>
          </div>
        </div>
      </section>

      {/* 2027 예상 순위 & 우승 확률 표 */}
      <section className="min-w-0 overflow-hidden rounded-card border border-line border-t-[3px] border-t-kbo-navy bg-surface px-4 pb-4 pt-4 shadow-card sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4">
          <div>
            <h2 className="text-[15.5px] font-bold tracking-[-0.025em] text-fg">
              2027 KBO 예상 순위 · 한국시리즈 우승 확률
            </h2>
            <p className="tnum mt-0.5 text-xs text-fg3">
              2026 공식 WAR + 국내 이동 {report.totalMovesReflected}건 반영 · 144경기 ×{' '}
              {report.iterations.toLocaleString()}회 시뮬레이션
            </p>
          </div>

          {/* 미계약 FA 가정 토글 */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-fg3">
              미계약 FA({unsignedTotal}명) 가정:
            </span>
            <div className="inline-flex rounded-control border border-line bg-surface2/70 p-0.5">
              <button
                type="button"
                onClick={() => setUnsignedMode('retain')}
                className={`rounded-chip px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                  unsignedMode === 'retain'
                    ? 'bg-surface text-accent shadow-sm'
                    : 'text-fg2 hover:text-fg'
                }`}
              >
                원소속 잔류
              </button>
              <button
                type="button"
                onClick={() => setUnsignedMode('leave')}
                className={`rounded-chip px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                  unsignedMode === 'leave'
                    ? 'bg-surface text-accent shadow-sm'
                    : 'text-fg2 hover:text-fg'
                }`}
              >
                이탈 차감
              </button>
            </div>
          </div>
        </div>

        <div className={`overflow-x-auto transition-opacity ${isLoading ? 'opacity-60' : 'opacity-100'}`}>
          <table className="w-full min-w-[740px] border-collapse">
            <thead>
              <tr>
                <th className={`${th} w-14`}>예상</th>
                <th className={`${th} text-left`}>구단</th>
                <th className={th}>26 WAR</th>
                <th className={th}>이적 ΔWAR</th>
                <th className={th}>27 예상 WAR</th>
                <th className={th}>예상 승-패</th>
                <th className={th}>PS 진출</th>
                <th className={th}>정규 1위</th>
                <th className={`${th} w-[180px] text-left pl-2`}>한국시리즈 우승</th>
                <th className={th}>외인 3+1</th>
              </tr>
            </thead>
            <tbody>
              {report.teams.map((team, idx) => {
                const barWidth = Math.max((team.championshipOdds / maxOdds) * 100, 3);
                const isFav = favoriteTeam !== 'NONE' && favoriteTeam === team.teamCode;
                const isSelected = selectedTeam === team.teamCode;
                const isCutlineAfter = idx === 4;

                return (
                  <React.Fragment key={team.teamCode}>
                    <tr
                      onClick={() => handleSelectTeamFromTable(team.teamCode)}
                      title="클릭하면 아래에서 해당 구단의 외국인·스토브리그 로스터를 바로 봅니다"
                      className={`cursor-pointer transition-colors hover:bg-surface2/60 ${
                        isSelected
                          ? 'bg-accent-soft/30'
                          : isFav
                            ? 'bg-accent-soft/15'
                            : ''
                      }`}
                    >
                      <td className={td}>
                        <div className="flex items-center justify-center gap-1">
                          <span
                            className={`text-[13px] font-bold ${
                              team.projectedRank <= 5 ? 'text-fg' : 'text-fg3'
                            }`}
                          >
                            {team.projectedRank}
                          </span>
                          <RankDeltaBadge delta={team.rankDelta} />
                        </div>
                      </td>

                      <td className="border-t border-hair py-2.5 pr-2 text-left">
                        <div className="flex items-center gap-2">
                          <TeamBadge team={team.teamCode} size={22} radius={6} />
                          <span className="text-[13px] font-bold tracking-[-0.02em] text-fg">
                            {team.shortName}
                          </span>
                          <span className="tnum text-[10.5px] text-fg3">
                            (26년 {team.rank2026}위)
                          </span>
                          {isFav && (
                            <span className="rounded-chip bg-accent-soft px-1.5 py-0.5 text-[10px] font-bold text-accent">
                              MY
                            </span>
                          )}
                        </div>
                      </td>

                      <td className={td}>{team.totalWar2026.toFixed(2)}</td>

                      <td className={`${td} ${deltaColorClass(team.deltaTotalWar)}`}>
                        {signedWar(team.deltaTotalWar)}
                      </td>

                      <td className={`${td} font-bold text-fg`}>
                        {team.projectedTotalWar.toFixed(2)}
                      </td>

                      <td className={td}>
                        {team.projectedWins.toFixed(1)}-{team.projectedLosses.toFixed(1)}
                      </td>

                      <td className={`${td} ${team.playoffOdds >= 50 ? 'font-semibold text-fg' : ''}`}>
                        {pct(team.playoffOdds)}%
                      </td>

                      <td className={td}>{pct(team.pennantOdds)}%</td>

                      <td className="border-t border-hair py-2.5 pl-2 pr-2">
                        <div className="flex items-center gap-2">
                          <div className="h-[14px] flex-1 overflow-hidden rounded-full bg-surface2">
                            <div
                              className={`h-full rounded-full ${
                                idx === 0 ? 'bg-kbo-red' : 'bg-accent'
                              }`}
                              style={{ width: `${barWidth}%` }}
                            />
                          </div>
                          <span className="scoreboard-num w-11 text-right text-[15px] font-bold text-fg">
                            {pct(team.championshipOdds)}%
                          </span>
                        </div>
                      </td>

                      <td className={td}>
                        <span
                          className={`inline-flex items-center rounded-chip px-2 py-0.5 text-[11px] font-bold ${
                            team.foreignSignedCount === 4
                              ? 'bg-win-soft text-win'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {team.foreignSignedCount}/4
                        </span>
                      </td>
                    </tr>

                    {isCutlineAfter && (
                      <tr>
                        <td colSpan={10} className="border-t border-dashed border-kbo-red/60 py-1 text-center">
                          <span className="text-[10.5px] font-bold text-kbo-red">
                            ▲ 5위 가을야구(포스트시즌) 진출 컷라인 ▲
                          </span>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        <p className="mt-3 text-[11px] text-fg3">
          구단 행을 클릭하면 아래 로스터 보드에서 해당 구단의 외국인(3명)·아시아쿼터(1명) 계약과 국내 IN/OUT 내역만 모아볼 수 있습니다.
        </p>
      </section>

      {/* 구단별 외국인(3) + 아시아쿼터(1) & 국내 스토브리그 보드 */}
      <section ref={rosterBoardRef} className="flex min-w-0 flex-col gap-3.5 scroll-mt-20">
        <div className="min-w-0 overflow-hidden rounded-card border border-line bg-surface p-4 shadow-card sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-accent">2027 외인 3 + 아시아쿼터 1 & 국내 IN/OUT</p>
              <h2 className="mt-0.5 text-[16px] font-bold tracking-[-0.025em] text-fg">
                구단별 스토브리그 전력 보강 · 외국인 계약 현황
              </h2>
              <p className="mt-0.5 text-xs text-fg3">
                외국인 선수 3명(투수 2·타자 1)과 2026~2027 신설 아시아쿼터 1명, 그리고 국내 FA·트레이드·보상선수 이동을 구단별로 정리했습니다.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void loadPreview(unsignedMode, true)}
                disabled={isRefreshing}
                className="rounded-chip border border-line bg-surface2/70 px-3 py-1.5 text-xs font-semibold text-fg2 transition-colors hover:border-accent/50 hover:text-accent disabled:opacity-50"
              >
                {isRefreshing ? '뉴스 스캔 중...' : '외인·FA 최신 뉴스 다시 확인'}
              </button>
              <Link
                href="/fa"
                className="rounded-chip bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent hover:opacity-80"
              >
                FA 시장 전체 보기 →
              </Link>
            </div>
          </div>

          {report.liveForeignMeta && (
            <p className="tnum mt-2 text-[11px] text-fg3">
              실시간 뉴스 자동 감지 연동 중 (미정 슬롯 기사 {report.liveForeignMeta.scannedHeadlines}건 스캔 ·
              독립 언론사 2곳 이상 공식 확정 보도 시 자동 반영)
            </p>
          )}

          {/* 구단 필터 칩 */}
          <div className="mt-3.5 flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedTeam('ALL')}
              className={`shrink-0 rounded-chip border px-3 py-1 text-xs transition-colors ${
                selectedTeam === 'ALL'
                  ? 'border-accent bg-accent-soft font-bold text-accent'
                  : 'border-line bg-surface2/50 font-medium text-fg2 hover:border-accent/40 hover:text-fg'
              }`}
            >
              전체 10개 구단
            </button>
            {report.teams.map((team) => {
              const active = selectedTeam === team.teamCode;
              return (
                <button
                  key={team.teamCode}
                  type="button"
                  onClick={() => setSelectedTeam(team.teamCode)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-chip border px-2.5 py-1 text-xs transition-colors ${
                    active
                      ? 'border-accent bg-accent-soft font-bold text-accent'
                      : 'border-line bg-surface2/50 font-medium text-fg2 hover:border-accent/40 hover:text-fg'
                  }`}
                >
                  <span className="tnum text-[10.5px] opacity-70">{team.projectedRank}</span>
                  <TeamBadge team={team.teamCode} size={15} radius={4} />
                  <span>{team.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 구단별 카드 목록 */}
        <div className="flex flex-col gap-3.5">
          {filteredTeams.map((team) => (
            <TeamOffseasonCard
              key={team.teamCode}
              team={team}
              unsignedMode={unsignedMode}
            />
          ))}
        </div>
      </section>

      {/* 모델 산출 방식 및 한계 투명성 안내 */}
      <section className="rounded-control border border-line bg-surface/60 px-5 py-4">
        <h3 className="text-[13.5px] font-bold tracking-[-0.025em] text-fg">
          2027 예상 순위는 어떻게 계산했나
        </h3>
        <p className="mt-2 text-[12.5px] leading-relaxed text-fg2">
          각 구단의 <strong className="font-semibold text-fg">2026 정규시즌 공식 팀 WAR(타자+투수)</strong>을
          출발점으로 삼고, 이번 스토브리그에서 확정된 국내 이동(FA 이적 · FA 보상선수 · 사인 앤드 트레이드 ·
          일반 트레이드 · 옵트아웃/방출 영입) 선수의 2026 공식 WAR을{' '}
          <strong className="font-semibold text-fg">영입 구단에 더하고 원소속 구단에서 뺀 값</strong>으로
          2027 예상 팀 WAR을 산출합니다. 이후 20% 평균 회귀를 적용해 팀당 144경기와 5강 포스트시즌을{' '}
          {report.iterations.toLocaleString()}회 시뮬레이션합니다.
        </p>
        <ul className="mt-2.5 list-disc space-y-1 pl-4 text-[11.5px] leading-relaxed text-fg3">
          <li>
            신규 외국인 선수, 아시아쿼터, 신인 드래프트, 군 제대 및 부상 복귀 선수는 검증되지 않은 임의의 WAR
            추정치를 만들지 않았습니다. 대신 구단별 카드에 2027 외국인(3)·아시아쿼터(1) 계약 현황을 함께
            표시해 정성 판단이 가능하도록 구성했습니다.
          </li>
          <li>
            국내 FA 시장(`/fa`)에서 추가 이적이 감지되면 이 페이지의 2027 예상 WAR과 순위에도 자동 반영됩니다.
            현재 데이터 기준일은 <span className="tnum font-semibold text-fg2">{report.asOf}</span>입니다.
          </li>
        </ul>
      </section>
    </div>
  );
};

function RankDeltaBadge({ delta }: { delta: number }) {
  if (delta > 0) {
    return <span className="text-[10.5px] font-bold text-win">▲{delta}</span>;
  }
  if (delta < 0) {
    return <span className="text-[10.5px] font-bold text-lose">▼{Math.abs(delta)}</span>;
  }
  return <span className="text-[10.5px] text-fg3">-</span>;
}

function TeamOffseasonCard({
  team,
  unsignedMode,
}: {
  team: Team2027Projection;
  unsignedMode: 'retain' | 'leave';
}) {
  return (
    <article className="rounded-card border border-line bg-surface p-4 shadow-card sm:p-5">
      {/* 카드 헤더 */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-hair pb-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="tnum inline-flex h-6 min-w-6 items-center justify-center rounded-chip bg-surface2 px-1.5 text-xs font-bold text-fg">
            {team.projectedRank}위
          </span>
          <TeamBadge team={team.teamCode} size={26} radius={7} />
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-[15px] font-bold tracking-[-0.025em] text-fg">{team.teamName}</h3>
              <RankDeltaBadge delta={team.rankDelta} />
              <span className="tnum text-[11px] text-fg3">
                (26년 {team.rank2026}위 · 우승 {pct(team.championshipOdds)}%)
              </span>
            </div>
            <p className="tnum text-[11.5px] text-fg3">
              26 WAR {team.totalWar2026.toFixed(2)} → 27 예상{' '}
              <strong className="font-bold text-fg">{team.projectedTotalWar.toFixed(2)}</strong>{' '}
              <span className={deltaColorClass(team.deltaTotalWar)}>
                ({signedWar(team.deltaTotalWar)})
              </span>
              {' · '}예상 {team.projectedWins.toFixed(1)}승 {team.projectedLosses.toFixed(1)}패
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`tnum rounded-chip px-2.5 py-0.5 text-[11px] font-bold ${
              team.foreignSignedCount === 4
                ? 'bg-win-soft text-win'
                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
            }`}
          >
            외인·아시아쿼터 {team.foreignSignedCount}/4 확정
          </span>
          <Link
            href={`/teams/${team.teamCode}#depth-chart`}
            className="rounded-chip bg-accent-soft px-2.5 py-0.5 text-[11px] font-bold text-accent hover:opacity-80"
          >
            2027 주전·후보 명단 →
          </Link>
          <Link
            href={`/teams/${team.teamCode}`}
            className="rounded-chip border border-line bg-surface2/60 px-2.5 py-0.5 text-[11px] font-semibold text-fg2 hover:border-accent/40 hover:text-fg"
          >
            구단 상세 →
          </Link>
        </div>
      </div>

      {/* 외국인 3명 + 아시아쿼터 1명 4-슬롯 그리드 */}
      <div className="mt-3.5">
        <p className="mb-2 text-[11.5px] font-semibold text-fg2">
          2027 외국인 (
          {`타자 ${team.foreignRoster.filter((s) => s.category === 'FOREIGN_HITTER').length} · 투수 ${team.foreignRoster.filter((s) => s.category === 'FOREIGN_PITCHER').length}`}
          ) + 아시아쿼터 (투수 1) 로스터
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {team.foreignRoster.map((slot, i) => {
            const isAsian = slot.category === 'ASIAN_QUOTA';
            const isPending = slot.status === '아직 미정';
            return (
              <div
                key={`${team.teamCode}-foreign-${i}`}
                className={`rounded-control border p-3 ${
                  isPending
                    ? 'border-dashed border-amber-500/45 bg-amber-500/[0.04]'
                    : isAsian
                      ? 'border-accent/35 bg-accent-soft/20'
                      : 'border-line bg-surface2/45'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`text-[10.5px] font-bold ${
                      isAsian ? 'text-accent' : isPending ? 'text-amber-700 dark:text-amber-300' : 'text-fg3'
                    }`}
                  >
                    {slot.slotLabel}
                  </span>
                  <div className="flex items-center gap-1">
                    {slot.liveDetected && (
                      <span className="rounded-chip bg-accent-soft px-1.5 py-0.5 text-[9.5px] font-bold text-accent">
                        자동감지
                      </span>
                    )}
                    <span
                      className={`rounded-chip px-1.5 py-0.5 text-[10px] font-bold ${statusBadgeClass(
                        slot.status,
                      )}`}
                    >
                      {slot.status}
                    </span>
                  </div>
                </div>

                <div className="mt-1.5 flex items-baseline justify-between gap-1.5">
                  <p
                    className={`truncate text-[13.5px] font-bold tracking-[-0.02em] ${
                      isPending ? 'text-amber-700 dark:text-amber-300' : 'text-fg'
                    }`}
                  >
                    {slot.name}
                  </p>
                  {slot.nationality && (
                    <span className="shrink-0 text-[10.5px] text-fg3">{slot.nationality}</span>
                  )}
                </div>

                <p className="tnum mt-1 text-[11.5px] font-semibold text-fg2">{slot.contractText}</p>
                <p className="mt-1 text-[11px] leading-snug text-fg3">{slot.note}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* 국내 스토브리그 IN / OUT */}
      <div className="mt-3.5 grid grid-cols-1 gap-2.5 md:grid-cols-2">
        <div className="rounded-control border border-line bg-surface2/35 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-bold text-win">국내 영입 (IN)</span>
            <span
              className={`tnum text-[11px] font-semibold ${
                team.inMoves.length > 0
                  ? deltaColorClass(team.inMoves.reduce((s, m) => s + m.war2026, 0))
                  : 'text-fg3'
              }`}
            >
              {team.inMoves.length > 0
                ? `${signedWar(team.inMoves.reduce((s, m) => s + m.war2026, 0))} WAR`
                : '변동 없음'}
            </span>
          </div>
          {team.inMoves.length === 0 ? (
            <p className="mt-1.5 text-[11.5px] text-fg3">확정된 외부 영입 없음</p>
          ) : (
            <ul className="mt-1.5 space-y-1.5">
              {team.inMoves.map((m) => (
                <li key={m.id} className="flex items-start justify-between gap-2 text-[12px]">
                  <div className="min-w-0">
                    <span className="font-bold text-fg">{m.name}</span>{' '}
                    <span className="text-[11px] text-fg3">
                      ({m.role} · {TEAM_ASSETS[m.fromTeam].shortName}→ · {m.moveType})
                    </span>
                    <p className="text-[10.5px] text-fg3">{m.note}</p>
                  </div>
                  <span className={`tnum shrink-0 font-bold ${deltaColorClass(m.war2026)}`}>
                    {signedWar(m.war2026)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-control border border-line bg-surface2/35 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11.5px] font-bold text-lose">국내 이탈 (OUT)</span>
            <span
              className={`tnum text-[11px] font-semibold ${
                team.outMoves.length > 0
                  ? deltaColorClass(-team.outMoves.reduce((s, m) => s + m.war2026, 0))
                  : 'text-fg3'
              }`}
            >
              {team.outMoves.length > 0
                ? `${signedWar(-team.outMoves.reduce((s, m) => s + m.war2026, 0))} WAR`
                : '변동 없음'}
            </span>
          </div>
          {team.outMoves.length === 0 ? (
            <p className="mt-1.5 text-[11.5px] text-fg3">확정된 외부 이탈 없음</p>
          ) : (
            <ul className="mt-1.5 space-y-1.5">
              {team.outMoves.map((m) => (
                <li key={m.id} className="flex items-start justify-between gap-2 text-[12px]">
                  <div className="min-w-0">
                    <span className="font-bold text-fg">{m.name}</span>{' '}
                    <span className="text-[11px] text-fg3">
                      ({m.role} · →{TEAM_ASSETS[m.toTeam].shortName} · {m.moveType})
                    </span>
                    <p className="text-[10.5px] text-fg3">{m.note}</p>
                  </div>
                  <span className={`tnum shrink-0 font-bold ${deltaColorClass(-m.war2026)}`}>
                    {signedWar(-m.war2026)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* 내부 FA 잔류 & 미계약 FA */}
      {(team.retainedFAs.length > 0 || team.unsignedOwnFAs.length > 0) && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-hair pt-2.5 text-[11.5px]">
          {team.retainedFAs.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-fg3">내부 FA 잔류:</span>
              {team.retainedFAs.map((fa) => (
                <span
                  key={`${team.teamCode}-ret-${fa.name}`}
                  className="tnum rounded-chip bg-surface2 px-2 py-0.5 text-[11px] font-medium text-fg2"
                >
                  {fa.name} ({fa.years} {fa.maxEok}억)
                </span>
              ))}
            </div>
          )}

          {team.unsignedOwnFAs.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-amber-700 dark:text-amber-300">
                미계약 FA{unsignedMode === 'leave' ? ' (이탈 차감 중)' : ''}:
              </span>
              {team.unsignedOwnFAs.map((fa) => (
                <span
                  key={`${team.teamCode}-uns-${fa.name}`}
                  className="tnum rounded-chip bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-200"
                >
                  {fa.name} ({fa.war2026 >= 0 ? `+${fa.war2026.toFixed(2)}` : fa.war2026.toFixed(2)})
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
