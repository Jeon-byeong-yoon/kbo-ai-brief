'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { SeasonRecords } from '@/types/season';
import {
  computeGoldenGloveRace,
  GoldenGloveCategoryKey,
  GoldenGloveSlot,
  GoldenGloveSlotId,
} from '@/lib/golden-glove';
import { TeamBadge } from '@/components/ui/TeamBadge';
import { GOLDEN_GLOVE_RESULTS, GOLDEN_GLOVE_SOURCE, GOLDEN_GLOVE_VOTE_SOURCE } from '@/lib/golden-glove-results';

/**
 * 야구장 다이아몬드 위 10개 골든글러브 슬롯의 실제 수비 위치 좌표 (백분율 %).
 * - 외야 3명: 좌익(OF1), 중견(OF2), 우익(OF3)
 * - 내야 4명: 3루수(3B, 좌측 베이스), 유격수(SS, 2-3루 사이), 2루수(2B, 1-2루 사이), 1루수(1B, 우측 베이스)
 * - 배터리 & 지명타자: 투수(P, 마운드), 포수(C, 홈플레이트), 지명타자(DH, 우측 하단 더그아웃)
 */
const FIELD_COORDS: Record<GoldenGloveSlotId, { left: string; top: string }> = {
  OF2: { left: '50%', top: '14%' }, // 중견 위치 (외야 2)
  OF1: { left: '20%', top: '24%' }, // 좌익 위치 (외야 1)
  OF3: { left: '80%', top: '24%' }, // 우익 위치 (외야 3)
  SS: { left: '34%', top: '43%' },  // 유격수 (2루-3루 간)
  '2B': { left: '66%', top: '43%' }, // 2루수 (1루-2루 간)
  '3B': { left: '19%', top: '61%' }, // 3루수 (좌측 3루 베이스)
  '1B': { left: '81%', top: '61%' }, // 1루수 (우측 1루 베이스)
  P: { left: '50%', top: '58%' },    // 투수 (마운드)
  C: { left: '50%', top: '84%' },    // 포수 (홈플레이트)
  DH: { left: '84%', top: '84%' },   // 지명타자 (더그아웃)
};

const CATEGORY_ORDER: readonly GoldenGloveCategoryKey[] = [
  'PITCHER',
  'CATCHER',
  'FIRST_BASE',
  'SECOND_BASE',
  'THIRD_BASE',
  'SHORTSTOP',
  'OUTFIELD',
  'DH',
];

export const GoldenGloveField: React.FC<{ records: SeasonRecords }> = ({ records }) => {
  const race = useMemo(() => computeGoldenGloveRace(records), [records]);
  const [selectedSlotId, setSelectedSlotId] = useState<GoldenGloveSlotId>('3B');

  const official = GOLDEN_GLOVE_RESULTS[records.year];
  const slots = official
    ? official.winners.map((winner) => ({
        slotId: winner.slotId,
        category: winner.category,
        shortLabel: winner.shortLabel,
        winner: { ...winner, headlineStat: `${winner.votes}표` },
      }))
    : race.slots;
  const selectedSlot = slots.find((slot) => slot.slotId === selectedSlotId) ?? slots[0];
  const activeSlot: GoldenGloveSlot | undefined = official
    ? undefined
    : race.slots.find((slot) => slot.slotId === selectedSlot?.slotId);
  const activeCategory = selectedSlot ? race.categories[selectedSlot.category] : null;
  const topMvpScore = race.mvpRace[0]?.score || 1;

  if (slots.length === 0) {
    return (
      <p className="py-16 text-center text-[13px] text-fg2">
        이 시즌의 골든글러브 후보 데이터를 산출할 수 없습니다.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-5 pt-2">
      {/* 상단: 시즌 MVP 레이스 Top 5 */}
      <div className="rounded-control border border-line bg-surface2/45 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold text-accent">
              {records.year} KBO 시즌 MVP 레이스 Top 5
            </span>
            <h3 className="mt-0.5 text-[16.5px] font-bold tracking-[-0.025em] text-fg">
              투·타 통합 기여도({race.hasWar ? 'WAR' : '공헌도 점수'}) 최상위 5인
            </h3>
          </div>
          <span className="rounded-chip bg-surface px-2.5 py-1 text-[11px] font-semibold text-fg3">
            {race.hasWar
              ? '네이버 공식 WAR 기준'
              : 'WAR 미제공 시즌 · OPS/ERA 기여도 환산 기준'}
          </span>
        </div>

        <div className="mt-3.5 grid gap-2.5 sm:grid-cols-5">
          {race.mvpRace.map((cand, index) => {
            const pct = Math.max(15, Math.min(100, (cand.score / topMvpScore) * 100));
            return (
              <div
                key={cand.playerId}
                className={`flex flex-col justify-between rounded-control border bg-surface p-3 ${
                  index === 0 ? 'border-accent shadow-card' : 'border-line'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`rounded-chip px-2 py-0.5 text-[10.5px] font-bold ${
                        index === 0
                          ? 'bg-accent text-white'
                          : 'bg-surface2 text-fg2'
                      }`}
                    >
                      MVP {index + 1}위
                    </span>
                    <span className="text-[11px] font-medium text-fg3">{cand.positionLabel}</span>
                  </div>

                  <div className="mt-2.5 flex items-center gap-2">
                    <TeamBadge team={cand.team} fallbackLabel={cand.team} size={28} radius={8} />
                    <div className="min-w-0">
                      <Link
                        href={`/players/${cand.playerId}`}
                        className="block truncate text-[14px] font-bold text-fg hover:text-accent hover:underline"
                      >
                        {cand.name}
                      </Link>
                      <p className="text-[11px] text-fg3">{cand.team}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-3">
                  <div className="flex items-baseline justify-between">
                    <span className="tnum text-[14.5px] font-bold text-accent">
                      {cand.headlineStat}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface2">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="tnum mt-1.5 truncate text-[11px] text-fg2">{cand.subStat}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 중단: 야구장 다이아몬드 포메이션 뷰 + 선택 포지션 경합 상세 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* 좌측 7칸: 야구장 그라운드 다이아몬드 포메이션 */}
        <div className="flex flex-col justify-between rounded-control border border-line bg-surface2/35 p-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <div>
              <span className="text-xs font-semibold text-accent">
                {official ? 'KBO 골든글러브 공식 결과' : 'KBO 골든글러브 8개 부문 · 베스트 10 포메이션'}
              </span>
              <h3 className="text-[15.5px] font-bold tracking-[-0.025em] text-fg">
                {official
                  ? `${records.year} 골든글러브 수상자 ${slots.length}명`
                  : `투수·포수·1루·2루·3루·유격수·외야(3)·지명타자 최고 ${race.hasWar ? 'WAR' : '성적'} 라인업`}
              </h3>
            </div>
            <span className="text-[11px] text-fg3">
              {official ? `${official.announcedOn} 발표` : '포지션을 클릭하면 우측에서 부문별 경합 후보를 비교합니다'}
            </span>
          </div>

          <div
            className="relative mx-auto aspect-[4/3.5] w-full max-w-[620px] overflow-hidden rounded-card border border-line bg-surface shadow-inner"
            aria-label={`${records.year} 골든글러브 야구장 포메이션`}
          >
            {/* 야구장 부채꼴 잔디 및 내야 다이아몬드 SVG */}
            <svg
              viewBox="0 0 600 520"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="outfieldGlow" cx="50%" cy="84%" r="75%">
                  <stop offset="0%" stopColor="rgb(var(--c-accent) / 0.14)" />
                  <stop offset="65%" stopColor="rgb(var(--c-accent) / 0.05)" />
                  <stop offset="100%" stopColor="rgb(var(--c-accent) / 0.01)" />
                </radialGradient>
              </defs>

              {/* 외야 부채꼴 영역 */}
              <path
                d="M 300 445 L 45 190 A 350 350 0 0 1 555 190 Z"
                fill="url(#outfieldGlow)"
                stroke="rgb(var(--c-accent) / 0.28)"
                strokeWidth="2"
              />

              {/* 외야 워닝트랙 아크 */}
              <path
                d="M 75 215 A 310 310 0 0 1 525 215"
                fill="none"
                stroke="rgb(var(--c-accent) / 0.18)"
                strokeWidth="1.5"
                strokeDasharray="5 5"
              />

              {/* 내야 다이아몬드 */}
              <polygon
                points="300,220 425,332 300,445 175,332"
                fill="rgb(var(--c-accent) / 0.07)"
                stroke="rgb(var(--c-accent) / 0.42)"
                strokeWidth="2"
              />

              {/* 베이스 (1루, 2루, 3루, 홈) 및 투수 마운드 */}
              <rect
                x="294"
                y="214"
                width="12"
                height="12"
                transform="rotate(45 300 220)"
                fill="rgb(var(--c-accent) / 0.7)"
              />
              <rect
                x="419"
                y="326"
                width="12"
                height="12"
                transform="rotate(45 425 332)"
                fill="rgb(var(--c-accent) / 0.7)"
              />
              <rect
                x="169"
                y="326"
                width="12"
                height="12"
                transform="rotate(45 175 332)"
                fill="rgb(var(--c-accent) / 0.7)"
              />
              <polygon
                points="300,451 293,444 293,437 307,437 307,444"
                fill="rgb(var(--c-accent))"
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

            {/* 10개 골든글러브 포지션 노드 */}
            {slots.map((slot) => {
              const coords = FIELD_COORDS[slot.slotId];
              const isSelected = selectedSlot?.slotId === slot.slotId;
              return (
                <button
                  key={slot.slotId}
                  type="button"
                  onClick={() => setSelectedSlotId(slot.slotId)}
                  style={{ left: coords.left, top: coords.top }}
                  className={`group absolute -translate-x-1/2 -translate-y-1/2 rounded-control border px-2.5 py-1.5 text-left transition-all ${
                    isSelected
                      ? 'z-20 scale-105 border-accent bg-surface shadow-card ring-2 ring-accent/25'
                      : 'z-10 border-line bg-surface/95 shadow-sm hover:z-20 hover:border-accent/50'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <TeamBadge
                      team={slot.winner.team}
                      fallbackLabel={slot.winner.team}
                      size={20}
                      radius={6}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-bold text-accent">{slot.shortLabel}</span>
                      </div>
                      <p className="truncate text-[12px] font-bold leading-tight text-fg">
                        {slot.winner.name}
                      </p>
                    </div>
                  </div>
                  <p className="tnum mt-0.5 text-[10.5px] font-semibold text-fg2">
                    {slot.winner.team} · {slot.winner.headlineStat}
                  </p>
                </button>
              );
            })}
          </div>

          <p className="mt-2.5 text-2xs leading-relaxed text-fg3">
            {official ? (
              <>
                <a href={GOLDEN_GLOVE_SOURCE} className="underline">KBO 공식 수상 명단</a>
                {' · '}
                <a href={GOLDEN_GLOVE_VOTE_SOURCE} className="underline">득표 결과</a>
              </>
            ) : 'KBO 골든글러브 8개 시상 부문에 맞춰 시즌 성적으로 유력 후보를 선정했습니다.'}
          </p>
        </div>

        {/* 우측 5칸: 선택한 포지션 부문의 수상자 & 경합 후보 비교 */}
        <div className="flex flex-col justify-between rounded-control border border-line bg-surface2/35 p-4 lg:col-span-5">
          {selectedSlot && activeCategory ? (
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-hair pb-3">
                <div>
                  <span className="text-xs font-semibold text-accent">
                    {official ? '부문별 공식 수상자' : '부문별 경합 레이스'}
                  </span>
                  <h3 className="mt-0.5 text-[16px] font-bold tracking-[-0.025em] text-fg">
                    {activeCategory.title}
                  </h3>
                </div>
                <span className="rounded-chip bg-accent-soft px-2.5 py-1 text-xs font-bold text-accent">
                  {official ? `유효표 ${official.totalVotes}표` : `정원 ${activeCategory.quota}명`}
                </span>
              </div>

              {/* 8개 부문 빠른 전환 탭 */}
              <div className="mt-3 flex flex-wrap gap-1">
                {CATEGORY_ORDER.map((catKey) => {
                  const firstSlot = slots.find((s) => s.category === catKey);
                  if (!firstSlot) return null;
                  const active = selectedSlot.category === catKey;
                  const labelMap: Record<GoldenGloveCategoryKey, string> = {
                    PITCHER: '투수',
                    CATCHER: '포수',
                    FIRST_BASE: '1루수',
                    SECOND_BASE: '2루수',
                    THIRD_BASE: '3루수',
                    SHORTSTOP: '유격수',
                    OUTFIELD: '외야수(3)',
                    DH: '지명타자',
                  };
                  return (
                    <button
                      key={catKey}
                      type="button"
                      onClick={() => setSelectedSlotId(firstSlot.slotId)}
                      className={`rounded-chip px-2.5 py-1 text-xs transition-colors ${
                        active
                          ? 'bg-accent font-bold text-white'
                          : 'bg-surface font-medium text-fg2 hover:text-fg'
                      }`}
                    >
                      {labelMap[catKey]}
                    </button>
                  );
                })}
              </div>

              {/* 해당 부문 후보 리스트 (수상권 + 차점자 경합) */}
              <div className="mt-3.5 space-y-2.5">
                {official?.winners.filter((winner) => winner.category === selectedSlot.category).map((winner) => (
                  <div key={winner.playerId} className="flex items-center justify-between gap-2 rounded-control border border-accent/45 bg-surface p-3 shadow-sm">
                    <div className="flex items-center gap-2.5">
                      <TeamBadge team={winner.team} fallbackLabel={winner.team} size={26} radius={7} />
                      <div>
                        <Link href={`/players/${winner.playerId}`} className="text-[13.5px] font-bold text-fg hover:text-accent hover:underline">
                          {winner.name}
                        </Link>
                        <p className="text-xs text-fg3">
                          {winner.team}{winner.seasonTeam && ` · 시즌 소속 ${winner.seasonTeam}`}
                        </p>
                      </div>
                    </div>
                    <span className="tnum text-sm font-bold text-accent">
                      {winner.votes}표 · {(winner.votes / official.totalVotes * 100).toFixed(1)}%
                    </span>
                  </div>
                ))}
                {activeSlot?.contenders.map((cand, idx) => {
                  const isWinner = idx < activeCategory.quota;
                  const leaderScore = activeSlot.contenders[0]?.score || 1;
                  const barPct = Math.max(12, Math.min(100, (cand.score / leaderScore) * 100));

                  return (
                    <div
                      key={cand.playerId}
                      className={`rounded-control border p-3 ${
                        isWinner
                          ? 'border-accent/45 bg-surface shadow-sm'
                          : 'border-line bg-surface/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`tnum flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                              isWinner
                                ? 'bg-accent text-white'
                                : 'bg-surface2 text-fg3'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <TeamBadge
                            team={cand.team}
                            fallbackLabel={cand.team}
                            size={26}
                            radius={7}
                          />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <Link
                                href={`/players/${cand.playerId}`}
                                className="text-[13.5px] font-bold text-fg hover:text-accent hover:underline"
                              >
                                {cand.name}
                              </Link>
                              <span className="text-xs text-fg3">
                                {cand.team} · {cand.positionLabel}
                              </span>
                              <span
                                className={`rounded-chip px-1.5 py-0.5 text-[10px] font-bold ${
                                  isWinner
                                    ? 'bg-accent-soft text-accent'
                                    : 'bg-surface2 text-fg3'
                                }`}
                              >
                                {isWinner ? '골든글러브 유력' : '차점 경합'}
                              </span>
                            </div>
                            <p className="tnum mt-0.5 text-[11.5px] text-fg2">{cand.subStat}</p>
                          </div>
                        </div>

                        <span className="tnum text-[14px] font-bold text-accent">
                          {cand.headlineStat}
                        </span>
                      </div>

                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface2">
                        <div
                          className={`h-full rounded-full ${
                            isWinner ? 'bg-accent' : 'bg-fg3/50'
                          }`}
                          style={{ width: `${barPct}%` }}
                        />
                      </div>

                      <div className="mt-2 grid grid-cols-5 gap-1 pt-1 text-center">
                        {cand.metrics.map((m) => (
                          <div key={m.label} className="rounded bg-surface2/60 px-1 py-1">
                            <p className="text-[10px] text-fg3">{m.label}</p>
                            <p className="tnum text-[11.5px] font-bold text-fg">{m.value}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="mt-4 rounded-control border border-line bg-surface px-3.5 py-2.5 text-[11.5px] leading-relaxed text-fg3">
            선수 이름을 클릭하면 해당 선수의 통산 연도별 커리어와 리그 상위 % 백분위 및 에이징 커브 상세 페이지로 이동합니다.
          </div>
        </div>
      </div>
    </div>
  );
};
