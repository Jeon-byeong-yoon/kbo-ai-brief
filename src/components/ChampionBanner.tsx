'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { TeamBadge } from '@/components/ui/TeamBadge';
import { TrophyIcon } from '@/components/ui/Icons';
import { TEAM_ASSETS, TEAM_CODES, type TeamCode } from '@/lib/team-assets';

const RESULT_SOURCE =
  'https://www.koreabaseball.com/MediaNews/News/BreakingNews/View.aspx?bdSe=62619';

interface TeamBannerBrief {
  kicker: string;
  headline: string;
  lines: readonly string[];
  isChampion?: boolean;
}

const TEAM_BANNER_BRIEFS: Record<TeamCode, TeamBannerBrief> = {
  SAMSUNG: {
    kicker: '2026 한국시리즈 우승 · 삼성 라이온즈',
    headline: '삼성 라이온즈의 우승을 축하합니다!',
    lines: [
      'KT 위즈를 4승 1패로 꺾고 통산 9번째 한국시리즈 우승을 차지했습니다. (2026 정규 2위 · 83승 58패 3무 · 승률 .589)',
      '2027 스토브리그: 원태인 4년 195억 잔류 · 외인 4/4 확정 (디아즈 · 후라도 · 브라이언 마타 · 잭 오러클린)',
    ],
    isChampion: true,
  },
  LG: {
    kicker: 'MY 팀 브리핑 · LG 트윈스',
    headline: 'LG 트윈스 — 2026 정규 4위 · 준플레이오프 진출',
    lines: [
      '2026 정규시즌 78승 65패 1무 (승률 .545 · 팀 타율 .264 · 팀 ERA 4.81) · 2025 LG 역대 KBO 팀 WAR 1위(56.67) 보유',
      '2027 스토브리그: 오스틴 딘 200만 달러 재계약 · 트리스탄 백 영입 등 외인 4/4 확정 (오스틴 · 톨허스트 · 트리스탄 백 · 존 케네디)',
    ],
  },
  KT: {
    kicker: 'MY 팀 브리핑 · KT 위즈',
    headline: 'KT 위즈 — 2026 정규시즌 1위 · 한국시리즈 준우승',
    lines: [
      '2026 정규시즌 90승 49패 5무 (승률 .647 · 팀 타율 .286 리그 1위 · 팀 ERA 4.14) · 2027 예상 순위 1순위',
      '2027 스토브리그: 마이클 로렌젠(100만 달러) · 루이스 소프 영입 등 외인 4/4 확정 (힐리어드 · 대니엘 · 로렌젠 · 소프)',
    ],
  },
  KIA: {
    kicker: 'MY 팀 브리핑 · KIA 타이거즈',
    headline: 'KIA 타이거즈 — 2026 정규 3위 · 플레이오프 진출',
    lines: [
      '2026 정규시즌 79승 63패 2무 (승률 .556 · 팀 타율 .271 · 팀 ERA 4.27) · 김도영 2026 골든글러브 3루수 수상',
      '2027 스토브리그: 홍창기 4년 100억 FA 영입 · 네일 · 올러 · 카스트로 · 시라카와 외인 4/4 전원 재계약 완료',
    ],
  },
  DOOSAN: {
    kicker: 'MY 팀 브리핑 · 두산 베어스',
    headline: '두산 베어스 — 2026 정규 5위 · 와일드카드 진출',
    lines: [
      '2026 정규시즌 73승 66패 5무 (승률 .525 · 팀 ERA 3.86 리그 1위) · 곽빈 2026 골든글러브 투수 수상',
      '2027 스토브리그: 박동원 4년 50억 · 배정대 사인앤트레이드 영입 · 호세 수아레즈 · 타카다 확정 (외인 2/4)',
    ],
  },
  SSG: {
    kicker: 'MY 팀 브리핑 · SSG 랜더스',
    headline: 'SSG 랜더스 — 2026 정규 6위 · 스토브리그 WAR 최대 상승',
    lines: [
      '2026 정규시즌 65승 74패 5무 (승률 .468 · 팀 타율 .259 · 팀 ERA 5.16) · 박성한 2026 골든글러브 유격수 수상',
      '2027 스토브리그: 구자욱 8년 308억 FA 영입 (+6.92 WAR 리그 최대 상승) · 리스 하인즈 · 아빌라 · 리차드슨 · 이와시타 외인 4/4 확정',
    ],
  },
  LOTTE: {
    kicker: 'MY 팀 브리핑 · 롯데 자이언츠',
    headline: '롯데 자이언츠 — 2026 정규 7위 · 외인 4/4 전원 재계약',
    lines: [
      '2026 정규시즌 64승 77패 3무 (승률 .454 · 팀 타율 .272 · 팀 ERA 4.72) · 빅터 레이예스 2026 골든글러브 외야수 수상',
      '2027 스토브리그: 임지열 트레이드 영입 · 레이예스 · 로드리게스 · 비슬리 · 이이무라 외인 4/4 전원 동행 확정',
    ],
  },
  NC: {
    kicker: 'MY 팀 브리핑 · NC 다이노스',
    headline: 'NC 다이노스 — 2026 정규 8위 · 김주원 10년 310억 비FA 체결',
    lines: [
      '2026 정규시즌 64승 78패 2무 (승률 .451 · 팀 타율 .270 · 팀 ERA 4.79) · 박민우 2026 골든글러브 2루수 수상',
      '2027 스토브리그: 김주원 10년 310억(역대 단일 최고액) 잔류 · 에드워드 줄리엔 · 제이슨 알렉산더 · 토다 확정 (외인 3/4)',
    ],
  },
  HANWHA: {
    kicker: 'MY 팀 브리핑 · 한화 이글스',
    headline: '한화 이글스 — 2026 정규 9위 · 외인 4/4 전면 개편 완료',
    lines: [
      '2026 정규시즌 57승 83패 4무 (승률 .407 · 팀 타율 .273 · 팀 ERA 5.26) · 허인서(포수) · 강백호(DH) 2026 골든글러브 수상',
      '2027 스토브리그: 스튜어트 페어차일드(80만 달러) · 트로이 왓슨 · 제시 숄턴스 · 왕옌청(30만 달러) 외인 4/4 확정',
    ],
  },
  KIWOOM: {
    kicker: 'MY 팀 브리핑 · 키움 히어로즈',
    headline: '키움 히어로즈 — 2026 정규 10위 · 대대적 전력 보강',
    lines: [
      '2026 정규시즌 50승 90패 4무 (승률 .357 · 팀 타율 .244 · 팀 ERA 5.30) · 2019 키움 역대 KBO 팀 WAR 2위(54.90) 보유',
      '2027 스토브리그: 김호령 4년 55억 · 정철원 · 함덕주 · 고종욱 영입 · 데이비슨 · 히우라 · 알칸타라 · 후쿠타니 외인 4/4 확정',
    ],
  },
};

function isTeamCode(value: string): value is TeamCode {
  return TEAM_CODES.includes(value as TeamCode);
}

export function ChampionBanner({ favoriteTeam }: { favoriteTeam?: string }) {
  const [storedTeam, setStoredTeam] = useState<string>('NONE');

  useEffect(() => {
    if (favoriteTeam !== undefined) return;
    try {
      setStoredTeam(localStorage.getItem('kbo_favorite_team') ?? 'NONE');
    } catch {
      setStoredTeam('NONE');
    }
  }, [favoriteTeam]);

  const activeTeam = favoriteTeam ?? storedTeam;

  // MY 팀을 고른 경우: 삼성은 우승 축하 배너, 그 외 구단은 해당 구단 로고 + 전용 브리핑 배너
  if (isTeamCode(activeTeam)) {
    const brief = TEAM_BANNER_BRIEFS[activeTeam];
    const asset = TEAM_ASSETS[activeTeam];

    return (
      <section
        aria-label={brief.isChampion ? '2026 KBO 한국시리즈 우승팀' : `${asset.name} MY 팀 브리핑`}
        className="relative overflow-hidden rounded-card border border-white/10 bg-gradient-to-br from-kbo-navy to-kbo-navy-deep p-5 text-white shadow-card sm:p-6"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rotate-45 rounded-lg border-2 border-[#E6C87A]/20"
        />
        <div className="relative flex items-start gap-4 sm:items-center">
          <div className="flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-control bg-white/95 p-1 shadow-sm">
            <TeamBadge team={activeTeam} size={48} radius={10} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#E6C87A]">
              {brief.isChampion ? <TrophyIcon size={14} /> : <span className="text-[10px]">◆</span>}
              {brief.kicker}
            </div>
            <h2 className="mt-1 text-[18.5px] font-extrabold leading-snug tracking-[-0.03em] text-white sm:text-[22px]">
              {brief.headline}
            </h2>
            <div className="mt-1.5 space-y-0.5 text-[12.5px] leading-relaxed text-white/80">
              {brief.lines.map((line, idx) => (
                <p key={idx}>{line}</p>
              ))}
            </div>
          </div>
        </div>

        <div className="relative mt-3.5 flex flex-wrap items-center gap-2 sm:ml-[74px]">
          {brief.isChampion ? (
            <>
              <Link
                href="/postseason"
                className="rounded-chip bg-white/15 px-3 py-1 text-xs font-bold text-white transition-colors hover:bg-white/25"
              >
                포스트시즌 대진표 보기 →
              </Link>
              <Link
                href="/teams/SAMSUNG#depth-chart"
                className="rounded-chip border border-white/20 px-3 py-1 text-xs font-semibold text-white/90 transition-colors hover:bg-white/10 hover:text-white"
              >
                삼성 2027 주전·후보 명단 →
              </Link>
              <a
                href={RESULT_SOURCE}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-chip border border-white/20 px-3 py-1 text-xs font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
              >
                KBO 우승 결과 ↗
              </a>
            </>
          ) : (
            <>
              <Link
                href={`/teams/${activeTeam}#depth-chart`}
                className="rounded-chip bg-white/15 px-3 py-1 text-xs font-bold text-white transition-colors hover:bg-white/25"
              >
                {asset.shortName} 2027 주전·후보 명단 →
              </Link>
              <Link
                href={`/teams/${activeTeam}#team-history`}
                className="rounded-chip border border-white/20 px-3 py-1 text-xs font-semibold text-white/90 transition-colors hover:bg-white/10 hover:text-white"
              >
                {asset.shortName} 역대 베스트10 · 팀 WAR →
              </Link>
              <Link
                href="/predictions"
                className="rounded-chip border border-white/20 px-3 py-1 text-xs font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
              >
                2027 예상 순위 · 외인 3+1 →
              </Link>
            </>
          )}
        </div>
      </section>
    );
  }

  // MY 팀이 '없음'일 때: 특정 구단 축하 배너 대신 중립 KBO Brief 리그 브리핑 배너
  return (
    <section
      aria-label="KBO Brief 리그 브리핑"
      className="relative overflow-hidden rounded-card border border-white/10 bg-gradient-to-br from-kbo-navy to-kbo-navy-deep p-5 text-white shadow-card sm:p-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rotate-45 rounded-lg border-2 border-[#E6C87A]/20"
      />
      <div className="relative flex items-start gap-4 sm:items-center">
        <img
          src="/icons/icon-192.png?v=2"
          alt="KBO Brief 로고"
          width={56}
          height={56}
          className="h-[54px] w-[54px] shrink-0 rounded-control object-cover ring-1 ring-white/25 shadow-sm"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#E6C87A]">
            <span className="text-[10px]">◆</span>
            KBO BRIEF · 2026–2027 스토브리그 &amp; 데이터 아카이브
          </div>
          <h2 className="mt-1 text-[18.5px] font-extrabold leading-snug tracking-[-0.03em] text-white sm:text-[22px]">
            상단 MY 팀에서 응원 구단을 선택해 보세요
          </h2>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/80">
            응원 구단을 고르면 이 배너가 내 팀 로고와 2026 성적 · 2027 스토브리그 · 외국인 현황 전용 브리핑으로 자동 전환됩니다.
          </p>
        </div>
      </div>
      <div className="relative mt-3.5 flex flex-wrap items-center gap-2 sm:ml-[70px]">
        <Link
          href="/predictions"
          className="rounded-chip bg-white/15 px-3 py-1 text-xs font-bold text-white transition-colors hover:bg-white/25"
        >
          2027 예상 순위 · 외인 3+1 →
        </Link>
        <Link
          href="/fa"
          className="rounded-chip border border-white/20 px-3 py-1 text-xs font-semibold text-white/90 transition-colors hover:bg-white/10 hover:text-white"
        >
          FA 시장 · 역대 대형 계약 →
        </Link>
        <Link
          href="/postseason"
          className="rounded-chip border border-white/20 px-3 py-1 text-xs font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
        >
          포스트시즌 대진표 →
        </Link>
      </div>
    </section>
  );
}
