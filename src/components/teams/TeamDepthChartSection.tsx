'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import type { DepthPlayerItem, DepthTag, TeamDepthChart2027 } from '@/lib/team-depth-chart';
import type { TeamCode } from '@/lib/team-assets';

function tagClass(tag: DepthTag): string {
  switch (tag) {
    case 'NEW':
    case '외인 NEW':
    case '아쿼 NEW':
      return 'bg-win-soft text-win';
    case '외인 재계약':
    case '아쿼 재계약':
      return 'bg-accent-soft text-accent';
    case '미계약 FA':
    case '아직 미정':
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-300';
    default:
      return 'bg-surface2 text-fg2';
  }
}

export const TeamDepthChartSection: React.FC<{ teamCode: TeamCode }> = ({ teamCode }) => {
  const [data, setData] = useState<TeamDepthChart2027 | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'ALL' | 'HITTERS' | 'PITCHERS'>('ALL');

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetch(`/api/teams/${teamCode}/depth-chart`)
      .then((r) => r.json())
      .then((j) => {
        if (alive && j.success && j.data) setData(j.data as TeamDepthChart2027);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [teamCode]);

  if (loading && !data) {
    return (
      <section
        id="depth-chart"
        className="scroll-mt-20 rounded-card border border-line bg-surface p-5 shadow-card"
      >
        <div className="flex items-center gap-2 text-xs text-fg3">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-accent" />
          2027 예상 주전 · 주전급 후보 명단을 불러오는 중입니다...
        </div>
      </section>
    );
  }

  if (!data) return null;

  return (
    <section
      id="depth-chart"
      aria-label={`${data.teamName} 2027 예상 주전 및 주전급 후보 명단`}
      className="scroll-mt-20 rounded-card border border-line border-t-[3px] border-t-kbo-navy bg-surface p-4 shadow-card sm:p-5"
    >
      {/* 헤더 & 탭 전환 */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hair pb-3.5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-accent">
              2027 Depth Chart · 스토브리그·외인 3+1 반영
            </span>
            <span className="tnum rounded-chip bg-surface2 px-2 py-0.5 text-[10.5px] font-semibold text-fg3">
              {data.asOf} 기준
            </span>
          </div>
          <h2 className="mt-0.5 text-[16.5px] font-bold tracking-[-0.025em] text-fg sm:text-[18px]">
            {data.teamName} 2027 예상 주전 · 주전급 후보 명단
          </h2>
          <p className="mt-0.5 text-xs text-fg3">
            2026 공식 1군 기록·수비 포지션에 확정 국내 이적, 2027 외국인(3)·아시아쿼터(1)를 반영해
            포지션별 주전 1순위와 주전급 후보(백업)를 정리했습니다.
          </p>
        </div>

        <div className="inline-flex rounded-control border border-line bg-surface2/70 p-0.5">
          {(
            [
              ['ALL', '전체 보기'],
              ['HITTERS', '야수 주전·후보'],
              ['PITCHERS', '투수 로테이션·불펜'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              className={`rounded-chip px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                view === id ? 'bg-surface text-accent shadow-sm' : 'text-fg2 hover:text-fg'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 요약 칩 스트립 */}
      <div className="mt-3 flex flex-wrap gap-2 text-[11.5px]">
        <span className="tnum rounded-chip border border-line bg-surface2/50 px-2.5 py-1 font-semibold text-fg2">
          야수 주전 {data.summary.starterHittersCount}명 · 후보 {data.summary.backupHittersCount}명
        </span>
        <span className="tnum rounded-chip border border-line bg-surface2/50 px-2.5 py-1 font-semibold text-fg2">
          선발 {data.summary.rotationCount}명 · 불펜 {data.summary.bullpenCount}명
        </span>
        {data.summary.newAcquisitionsCount > 0 && (
          <span className="tnum rounded-chip bg-win-soft px-2.5 py-1 font-bold text-win">
            NEW 영입 {data.summary.newAcquisitionsCount}명
          </span>
        )}
        {data.summary.unsignedFaCount > 0 && (
          <span className="tnum rounded-chip bg-amber-500/15 px-2.5 py-1 font-bold text-amber-700 dark:text-amber-300">
            미계약 FA {data.summary.unsignedFaCount}명
          </span>
        )}
        {data.summary.pendingForeignCount > 0 && (
          <span className="tnum rounded-chip border border-dashed border-amber-500/50 bg-amber-500/[0.06] px-2.5 py-1 font-bold text-amber-700 dark:text-amber-300">
            외인 미정 {data.summary.pendingForeignCount}자리
          </span>
        )}
      </div>

      {/* 1) 야수진 포지션별 주전 & 주전급 후보 */}
      {(view === 'ALL' || view === 'HITTERS') && (
        <div className="mt-4">
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-[13.5px] font-bold tracking-[-0.02em] text-fg">
              야수진 9포지션 주전 & 주전급 후보
            </h3>
            <span className="text-[11px] text-fg3">좌측 주전 · 우측 백업 후보 (선수 클릭 시 상세)</span>
          </div>

          <div className="divide-y divide-hair rounded-control border border-line bg-surface2/25">
            {data.hitters.map((group) => (
              <div
                key={group.positionKey}
                className="grid grid-cols-1 gap-2.5 p-3 lg:grid-cols-[120px_minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start"
              >
                {/* 포지션 라벨 */}
                <div className="flex items-center gap-2 lg:pt-1">
                  <span className="inline-flex h-6 min-w-[34px] items-center justify-center rounded-chip bg-accent-soft px-2 text-[11px] font-bold text-accent">
                    {group.positionKey}
                  </span>
                  <span className="text-[12.5px] font-bold text-fg">{group.label}</span>
                </div>

                {/* 주전 (1명 또는 외야 3명) */}
                <div className="space-y-1.5">
                  {group.starters.map((player) => (
                    <DepthPlayerCard key={player.id} player={player} prominent />
                  ))}
                </div>

                {/* 주전급 후보 / 백업 */}
                <div className="space-y-1.5">
                  <p className="text-[10.5px] font-semibold text-fg3 lg:hidden">주전급 후보</p>
                  {group.backups.length === 0 ? (
                    <p className="rounded-chip border border-dashed border-hair px-2.5 py-2 text-[11px] text-fg3">
                      1군 등록 백업 후보 없음
                    </p>
                  ) : (
                    group.backups.map((player) => (
                      <DepthPlayerCard key={player.id} player={player} />
                    ))
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2) 투수진 선발 로테이션 & 필승조/마무리/후보 */}
      {(view === 'ALL' || view === 'PITCHERS') && (
        <div className="mt-5 space-y-4">
          {/* 선발 1–5선발 로테이션 */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-[13.5px] font-bold tracking-[-0.02em] text-fg">
                예상 선발 로테이션 (1–5선발) & 선발 후보
              </h3>
              <span className="text-[11px] text-fg3">2027 외인·아쿼 투수 우선 배치</span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {data.rotation.map((p) => (
                <PitcherTile key={p.id} player={p} highlight />
              ))}
            </div>

            {data.rotationBackups.length > 0 && (
              <div className="mt-2.5 rounded-control border border-hair bg-surface2/35 p-2.5">
                <p className="mb-1.5 text-[11px] font-semibold text-fg3">
                  선발 후보군 (6–8선발 · 대체 선발)
                </p>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  {data.rotationBackups.map((p) => (
                    <DepthPlayerCard key={p.id} player={p} />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 마무리 & 필승조 + 불펜 후보 */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-[13.5px] font-bold tracking-[-0.02em] text-fg">
                마무리 · 필승조 불펜 & 불펜 후보군
              </h3>
              <span className="text-[11px] text-fg3">2026 세이브·홀드·WAR 기준</span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
              {data.closer && <PitcherTile player={data.closer} highlight accentCloser />}
              {data.setupRelievers.map((p) => (
                <PitcherTile key={p.id} player={p} />
              ))}
            </div>

            {data.bullpenBackups.length > 0 && (
              <div className="mt-2.5 rounded-control border border-hair bg-surface2/35 p-2.5">
                <p className="mb-1.5 text-[11px] font-semibold text-fg3">불펜 후보 / 추격조</p>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                  {data.bullpenBackups.map((p) => (
                    <DepthPlayerCard key={p.id} player={p} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <p className="mt-4 text-[11px] leading-relaxed text-fg3">
        ※ 2026 정규시즌 1군 기록·수비 포지션과 확정 스토브리그 이동·외국인(3+1) 계약을 조합한 예상 뎁스
        차트입니다. 신인·군 제대·부상 복귀 선수는 1군 표본이 없어 제외되었으며, 미확정 외국인 자리는
        정직하게 &ldquo;아직 미정&rdquo;으로 표기합니다.
      </p>
    </section>
  );
};

function DepthPlayerCard({
  player,
  prominent = false,
}: {
  player: DepthPlayerItem;
  prominent?: boolean;
}) {
  const inner = (
    <div
      className={`flex items-center justify-between gap-2 rounded-control border px-2.5 py-2 transition-colors ${
        player.isPendingSlot
          ? 'border-dashed border-amber-500/45 bg-amber-500/[0.05]'
          : prominent
            ? 'border-line bg-surface hover:border-accent/40'
            : 'border-hair bg-surface/75 hover:border-accent/35'
      }`}
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1">
          {player.roleBadge && (
            <span
              className={`rounded-chip px-1.5 py-0.5 text-[9.5px] font-bold ${
                prominent ? 'bg-accent-soft text-accent' : 'bg-surface2 text-fg3'
              }`}
            >
              {player.roleBadge}
            </span>
          )}
          <span
            className={`truncate text-[12.5px] font-bold ${
              player.isPendingSlot ? 'text-amber-700 dark:text-amber-300' : 'text-fg'
            }`}
          >
            {player.name}
          </span>
          {player.tags.map((tag) => (
            <span
              key={`${player.id}-${tag}`}
              className={`rounded-chip px-1.5 py-0.5 text-[9.5px] font-bold ${tagClass(tag)}`}
            >
              {tag}
            </span>
          ))}
        </div>
        <p className="tnum mt-0.5 truncate text-[10.5px] text-fg3">{player.statSummary}</p>
      </div>

      <div className="shrink-0 text-right">
        {player.war2026 !== null ? (
          <>
            <p className="text-[9.5px] text-fg3">26 WAR</p>
            <p
              className={`tnum text-[12px] font-bold ${
                player.war2026 >= 2
                  ? 'text-accent'
                  : player.war2026 < 0
                    ? 'text-lose'
                    : 'text-fg2'
              }`}
            >
              {player.war2026.toFixed(2)}
            </p>
          </>
        ) : (
          <span className="text-[10.5px] font-semibold text-fg3">{player.note ?? '신규'}</span>
        )}
      </div>
    </div>
  );

  if (player.playerId) {
    return (
      <Link href={`/players/${player.playerId}`} className="block">
        {inner}
      </Link>
    );
  }
  return inner;
}

function PitcherTile({
  player,
  highlight = false,
  accentCloser = false,
}: {
  player: DepthPlayerItem;
  highlight?: boolean;
  accentCloser?: boolean;
}) {
  const inner = (
    <div
      className={`flex h-full flex-col justify-between rounded-control border p-3 transition-colors ${
        player.isPendingSlot
          ? 'border-dashed border-amber-500/45 bg-amber-500/[0.05]'
          : accentCloser
            ? 'border-accent/45 bg-accent-soft/20 hover:border-accent'
            : highlight
              ? 'border-line bg-surface hover:border-accent/40'
              : 'border-hair bg-surface2/40 hover:border-accent/35'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-1">
          <span
            className={`rounded-chip px-1.5 py-0.5 text-[10px] font-bold ${
              accentCloser || highlight ? 'bg-accent-soft text-accent' : 'bg-surface2 text-fg3'
            }`}
          >
            {player.roleBadge}
          </span>
          {player.war2026 !== null && (
            <span className="tnum text-[11px] font-bold text-fg2">
              WAR {player.war2026.toFixed(2)}
            </span>
          )}
        </div>

        <p
          className={`mt-1.5 truncate text-[13.5px] font-bold tracking-[-0.02em] ${
            player.isPendingSlot ? 'text-amber-700 dark:text-amber-300' : 'text-fg'
          }`}
        >
          {player.name}
        </p>

        {player.tags.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1">
            {player.tags.map((tag) => (
              <span
                key={`${player.id}-${tag}`}
                className={`rounded-chip px-1.5 py-0.5 text-[9.5px] font-bold ${tagClass(tag)}`}
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <p className="tnum mt-2 text-[10.5px] leading-snug text-fg3">{player.statSummary}</p>
    </div>
  );

  if (player.playerId) {
    return (
      <Link href={`/players/${player.playerId}`} className="block h-full">
        {inner}
      </Link>
    );
  }
  return inner;
}
