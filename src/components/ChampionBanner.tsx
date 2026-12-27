import { TeamBadge } from '@/components/ui/TeamBadge';
import { TrophyIcon } from '@/components/ui/Icons';
import Link from 'next/link';

const RESULT_SOURCE = 'https://www.koreabaseball.com/MediaNews/News/BreakingNews/View.aspx?bdSe=62619';

export function ChampionBanner() {
  return (
    <section
      aria-label="2026 KBO 한국시리즈 우승팀"
      className="relative overflow-hidden rounded-card border border-white/10 bg-gradient-to-br from-kbo-navy to-kbo-navy-deep p-5 text-white shadow-card sm:p-6"
    >
      {/* 은은한 야구 다이아몬드 기하학 포인트 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rotate-45 rounded-lg border-2 border-[#E6C87A]/20"
      />
      <div className="relative flex items-start gap-4 sm:items-center">
        <div className="flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-control bg-white/95 p-1 shadow-sm">
          <TeamBadge team="SAMSUNG" size={48} radius={10} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#E6C87A]">
            <TrophyIcon size={14} />
            2026 한국시리즈 우승 · 삼성 라이온즈
          </div>
          <h2 className="mt-1 text-[19px] font-extrabold leading-snug tracking-[-0.03em] text-white sm:text-[23px]">
            삼성 라이온즈의 우승을 축하합니다!
          </h2>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-white/80">
            KT 위즈를 4승 1패로 꺾고 통산 9번째 한국시리즈 우승을 차지했습니다.
            <span className="ml-1">2026 정규시즌 1위는 KT 위즈입니다.</span>
          </p>
        </div>
      </div>
      <div className="relative mt-3.5 flex flex-wrap items-center gap-2.5 sm:ml-[74px]">
        <Link
          href="/postseason"
          className="rounded-chip bg-white/15 px-3 py-1 text-xs font-bold text-white transition-colors hover:bg-white/25"
        >
          포스트시즌 대진표 보기 →
        </Link>
        <a
          href={RESULT_SOURCE}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-chip border border-white/20 px-3 py-1 text-xs font-semibold text-white/85 transition-colors hover:bg-white/10 hover:text-white"
        >
          KBO 우승 결과 ↗
        </a>
      </div>
    </section>
  );
}
